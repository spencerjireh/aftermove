import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { randomUUID } from 'node:crypto'
import { dialog } from 'electron'
import { Chess } from 'chess.js'
import { parse as parsePgn } from 'pgn-parser'
import { detectOpeningFromPgn } from '@main/opening/detectOpening'
import { getDb } from '@main/services/db'
import type Database from 'better-sqlite3'
import type { GameLibraryService } from '@main/services/GameLibraryService'
import type {
  ImportJobResult,
  ImportedPositionResult
} from '@shared/types/library'
import type { GameMode } from '@shared/types/game'

type DialogLike = Pick<typeof dialog, 'showOpenDialog' | 'showSaveDialog'>
type ReadFileLike = typeof readFile
type WriteFileLike = typeof writeFile

export class ImportExportService {
  constructor(
    private gameLibraryService: GameLibraryService,
    private dialogService: DialogLike = dialog,
    private readFileImpl: ReadFileLike = readFile,
    private writeFileImpl: WriteFileLike = writeFile,
    private db: Database.Database = getDb()
  ) {}

  async importPgnFiles(): Promise<ImportJobResult> {
    const selected = await this.dialogService.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'PGN', extensions: ['pgn'] }]
    })

    if (selected.canceled || selected.filePaths.length === 0) {
      return this.persistImportJob({
        id: randomUUID(),
        importedCount: 0,
        skippedCount: 0,
        failedCount: 0,
        items: []
      })
    }

    const files = await Promise.all(
      selected.filePaths.map(async (filePath) => ({
        fileName: basename(filePath),
        content: await this.readFileImpl(filePath, 'utf8')
      }))
    )

    return this.importPgnContents(files)
  }

  async importPgnContents(
    files: Array<{ fileName: string; content: string }>
  ): Promise<ImportJobResult> {
    const items: ImportJobResult['items'] = []

    for (const file of files) {
      try {
        const parsedGames = parsePgn(file.content)

        for (const parsedGame of parsedGames) {
          const chess = new Chess()
          const reconstructedPgn = this.serializeParsedGame(parsedGame)
          chess.loadPgn(reconstructedPgn)
          const existing = this.gameLibraryService
            .listGames({
              search: undefined,
              mode: 'ALL',
              result: 'ALL',
              source: 'ALL',
              reviewed: 'ALL'
            })
            .items.find((item) => item.pgn === chess.pgn())

          const detectedOpening = detectOpeningFromPgn(chess.pgn())

          if (existing) {
            items.push({
              fileName: file.fileName,
              status: 'SKIPPED',
              reason: 'Duplicate PGN',
              gameId: existing.id
            })
            continue
          }

          const saved = this.gameLibraryService.saveGame({
            mode: 'ANALYSIS',
            source: 'IMPORTED_PGN',
            result: (parsedGame.headers.find(
              (header) => header.name === 'Result'
            )?.value ?? '*') as '*' | '1-0' | '0-1' | '1/2-1/2',
            finalFen: chess.fen(),
            pgn: chess.pgn(),
            whiteName:
              parsedGame.headers.find((header) => header.name === 'White')
                ?.value ?? null,
            blackName:
              parsedGame.headers.find((header) => header.name === 'Black')
                ?.value ?? null,
            openingName:
              detectedOpening?.name ??
              parsedGame.headers.find((header) => header.name === 'Opening')
                ?.value ?? null,
            playedAt:
              parsedGame.headers.find((header) => header.name === 'Date')
                ?.value ?? null
          })

          items.push({
            fileName: file.fileName,
            status: 'IMPORTED',
            gameId: saved.id
          })
        }
      } catch (error) {
        items.push({
          fileName: file.fileName,
          status: 'FAILED',
          reason: error instanceof Error ? error.message : 'Invalid PGN'
        })
      }
    }

    return this.persistImportJob({
      id: randomUUID(),
      importedCount: items.filter((item) => item.status === 'IMPORTED').length,
      skippedCount: items.filter((item) => item.status === 'SKIPPED').length,
      failedCount: items.filter((item) => item.status === 'FAILED').length,
      items
    })
  }

  async importFen(
    fen: string,
    mode: GameMode = 'ANALYSIS'
  ): Promise<ImportedPositionResult> {
    void mode
    const chess = new Chess(fen)
    return { fen: chess.fen() }
  }

  async exportGameToPgn(gameId: string, pgn: string): Promise<void> {
    const target = await this.dialogService.showSaveDialog({
      defaultPath: `${gameId}.pgn`,
      filters: [{ name: 'PGN', extensions: ['pgn'] }]
    })

    if (!target.canceled && target.filePath) {
      await this.writeFileImpl(target.filePath, pgn, 'utf8')
    }
  }

  private persistImportJob(result: ImportJobResult): ImportJobResult {
    this.db
      .prepare(
        `INSERT INTO import_jobs (
          id, source_kind, status, imported_count, skipped_count, failed_count,
          report_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        result.id,
        'PGN',
        result.failedCount > 0 ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED',
        result.importedCount,
        result.skippedCount,
        result.failedCount,
        JSON.stringify(result),
        new Date().toISOString()
      )

    return result
  }

  private serializeParsedGame(parsedGame: {
    headers: Array<{ name: string; value: string }>
    moves: Array<{ move: string }>
  }) {
    const headers = parsedGame.headers
      .map((header) => `[${header.name} "${header.value}"]`)
      .join('\n')
    const moves = parsedGame.moves.map((move) => move.move).join(' ')

    return headers ? `${headers}\n\n${moves}` : moves
  }
}

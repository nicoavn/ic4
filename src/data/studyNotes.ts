import notesFile from '@/data/study-notes.json'

export type StudyNote = {
  what: string
  why: string
  good: { l1: string; l2: string; l3: string }
  wrongTurns: string[]
  dependsOn: string[]
  practice: { questionId: string; prompt: string; scenario?: string }[]
}

const notes = notesFile.notes as Record<string, StudyNote>

export const STUDY_NOTES_VERSION = notesFile.bankVersion

export function getStudyNote(subconceptId: string): StudyNote | undefined {
  return notes[subconceptId]
}

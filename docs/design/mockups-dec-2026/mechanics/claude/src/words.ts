/** What a game's sheet and notes say. */
export interface IdeaWords { title: string; size: "Bold" | "Middle" | "Modest"; line: string; frames: string[]; does: string; master: string; score: string; modes: string }
export interface Words { id: string; name: string; rank: number; group: "Retro" | "Strategy" | "Joulz" | "Cards & Board"; practice?: boolean; strong?: boolean; played: string; ideas: Record<string, IdeaWords>; pick: string; why: string; chose?: string }

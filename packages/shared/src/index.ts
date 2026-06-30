export type Gender = 'male' | 'female'
export type CalendarType = 'solar' | 'lunar'

export interface BirthPayload {
  name?: string
  gender: Gender
  calendar: CalendarType
  birth_date: string
  birth_time: string
  timezone?: string
  birth_place?: string
  use_true_solar_time?: boolean
}

export interface Star {
  name: string
  category: 'major' | 'minor'
  transformation?: string | null
}

export interface Palace {
  name: string
  branch: string
  stars: Star[]
}

export interface ChartPayload {
  profile: Record<string, unknown>
  life_palace: string
  body_palace: string
  palaces: Palace[]
  transformations: Record<string, string>
  decades: Array<{ palace: string; age_start: number; age_end: number }>
  annual: { year: number; palace: string; branch: string }
  chart_version: string
}

export interface ReportPayload {
  id: string
  chart_version: string
  rules_version: string
  prompt_version: string
  style: string
  sections: Record<string, string>
  input_snapshot: ChartPayload
  rule_matches: Array<Record<string, unknown>>
  disclaimer: string
}

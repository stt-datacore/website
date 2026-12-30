import { Icon } from "./game-elements"

export interface EventLeaderboard {
  instance_id: number
  leaderboard: Leaderboard[]
}

export interface Leaderboard {
  dbid: number
  display_name: string
  pid: number
  avatar?: Icon
  level: number
  uid: number
  rank: number
  score: number
  fleetid?: number
  fleetname: any
}

// Stripped, modified version of GameData for Event Planner, Shuttle Helper, and Voyage tools
export interface IEventData {
	symbol: string;
	name: string;
	description: string;
	bonus_text: string;
	content_types: string[];	/* shuttles, gather, etc. */
	seconds_to_start: number;
	seconds_to_end: number;
	image: string;
	bonus: string[];	/* ALL bonus crew by symbol */
  bonus_ships: string[];	/* ALL bonus ships by symbol */
	featured_ships: string[];	/* ONLY featured ships by symbol */
	featured: string[];	/* ONLY featured crew by symbol */
	bonusGuessed?: boolean;
  factions?: number[]
  instance_id?: number
};

export interface EventInstance {
  instance_id: number
  fixed_instance_id: number
  event_id: number
  event_name: string
  image: string
  event_details: boolean
  rerun: boolean,
  content_types: string[];
  event_date: Date;
}

export interface EventScoring {
  type: 'crew' | 'trait' | 'variant';
  symbol: string;
  score: number;
}

export interface EventScoreSet {
  crew: EventScoring[];
  traits: EventScoring[];
  variants: EventScoring[];
}
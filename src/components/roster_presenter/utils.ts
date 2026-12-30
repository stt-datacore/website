import { CrewMember } from '../../model/crew';

export function sortCrewByTiebreaker(a: CrewMember, b: CrewMember, matchInGameSort: boolean = false): number {
	// In-game tiebreaker appears to be crew symbol in reverse order
	//	Forced sorting by en locale is unconfirmed
	if (matchInGameSort) return b.symbol.localeCompare(a.symbol, 'en');
	// Break ties by name
	return a.name.localeCompare(b.name);
}

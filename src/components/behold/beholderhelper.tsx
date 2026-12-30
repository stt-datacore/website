import React from 'react';
import {

} from 'semantic-ui-react';

import { GlobalContext } from '../../context/globalcontext';
import { StorageContext } from '../../context/storagecontext';
import { useStateWithStorage } from '../../utils/storage';

import { IPresenterData, IPresenterSession } from '../roster_presenter/model';
import { RosterPresenter } from '../roster_presenter/rosterpresenter';

import { BeholdPicker } from './beholdpicker';
import { DEFAULT_COLUMNS } from './prefsdefaults';

const defaultSession: IPresenterSession = {
	initialized: false,
	layout: 'classic',
	buffs: 'max',
	columns: DEFAULT_COLUMNS,
	sortField: { id: '' },
	filters: {},
	controls: ['crew_picker'],
	sortDirection: 'ascending',
	page: 1
};

type BeholdHelperProps = {
	initSelections: string[];
};

export const BeholdHelper = (props: BeholdHelperProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;

	const { initialized: prefsLoaded, getPref } = React.useContext(StorageContext);

	// Persist
	const [session, setSession] = useStateWithStorage<IPresenterSession>('behold/session', defaultSession);

	React.useEffect(() => {
		if (!prefsLoaded || session.initialized) return;
		setSession({
			...session,
			initialized: true,
			layout: getPref('behold.layout'),
			columns: getPref('behold.tableColumns')
		});
	}, [prefsLoaded]);

	// const roster = React.useMemo<IPresenterData>(() => {
	// 	if (playerData) {
	// 		return {
	// 			data: playerData.player.character.crew,
	// 			type: 'myCrew'
	// 		};
	// 	}
	// 	return {
	// 		data: globalContext.core.crew,
	// 		type: 'allCrew'
	// 	};
	// }, [playerData]);

	const roster = React.useMemo<IPresenterData>(() => {
		return {
			data: globalContext.core.crew,
			type: 'allCrew'
		};
	}, []);

	if (!session.initialized) return <></>;

	return (
		<React.Fragment>
			<BeholdPicker
				session={session}
				setSession={setSession}
			/>
			<RosterPresenter
				roster={roster}
				session={session}
				setSession={setSession}
			/>
		</React.Fragment>
	);
};

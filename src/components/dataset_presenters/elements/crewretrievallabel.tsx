import React from 'react';
import {
	Label,
	SemanticCOLORS
} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';
import { GlobalContext } from '../../../context/globalcontext';
import { prettyObtained, printPortalStatus } from '../../../utils/crewutils';
import CONFIG from '../../CONFIG';

type CrewRetrievalLabelProps = {
	crew: CrewMember;
	showRetrievable?: boolean;
};

export const CrewRetrievalLabel = (props: CrewRetrievalLabelProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;
	const { crew, showRetrievable } = props;

	const comboCount: number = crew.unique_polestar_combos?.length ?? 0;

	let content: string = '';
	let labelColor: SemanticCOLORS | undefined;
	let fontColor: string | undefined;
	if (printPortalStatus(crew, t) === t('global.never')) {
		content = prettyObtained(crew, t, true);
		fontColor = CONFIG.RARITIES[5].color;
	}
	else if (!crew.in_portal) {
		content = t('base.not_yet_in_portal');
	}
	else if (comboCount === 0) {
		content = t('base.not_uniquely_retrievable');
		labelColor = 'red';
	}
	else {
		if (!showRetrievable) return <></>;
		content = t('base.uniquely_retrievable');
		fontColor = 'lightgreen';
	}

	return (
		<Label color={labelColor}>
			<span style={{ color: fontColor }}>
				{content}
			</span>
		</Label>
	);
};

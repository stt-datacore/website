import React from 'react';

import { GlobalContext } from '../context/globalcontext';
import DataPageLayout from '../components/page/datapagelayout';
import { BeholdHelper } from '../components/behold/beholderhelper';

type BeholdsPageProps = {
	location: any;
};

const BeholdsPage = (props: BeholdsPageProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { t } = globalContext.localized;

	const crewFromUrl = React.useMemo<string[]>(() => {
		let crewFromUrl: string[] = [];
		if (props.location) {
			const urlParams = new URLSearchParams(props.location.search);
			if (urlParams.has('crew')) crewFromUrl = urlParams.getAll('crew');
		}
		return crewFromUrl;
	}, [props.location]);

	return (
		<DataPageLayout
			pageTitle={t('menu.tools.behold_helper')}
			pageDescription={t('behold_helper.heading')}
			playerPromptType='recommend'
			demands={['current_weighting', 'gauntlets', 'keystones']}
		>
			<React.Fragment>
				<BeholdHelper
					initSelections={crewFromUrl}
				/>
			</React.Fragment>
		</DataPageLayout>
	);
};

export default BeholdsPage;

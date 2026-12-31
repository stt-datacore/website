import React from 'react';
import { Link } from 'react-router-dom';
import {
	Icon,
	Label,
	Popup,
	Table
} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';
import { GlobalContext } from '../../../context/globalcontext';

import CONFIG from '../../CONFIG';
import { CrewOwnedRarities } from '../../dataset_presenters/elements/crewownedrarities';
import { CrewTarget } from '../../hovering/crewhoverstat';

import { IColumnSchemas, IDefinedSchemas } from '../model';

const StickyColumns: IColumnSchemas = {
	/* Crew [Desktop] */
	'_sticky_desktop_crew': ({ id, t, f, pinnedId }) => {
		const title: string = t('base.crew');
		return {
			id,
			title,
			className: 'sticky desktop',
			sortField: { id: 'name', title, stringValue: true },
			renderComplexCell: (datum) => (
				<CrewDesktopCell
					crew={datum as CrewMember}
					pinned={!!f.pin_mode && datum.id === pinnedId}
				/>
			),
			exports: []
		};
	},
	/* Avatar [Mobile] */
	'_sticky_mobile_avatar': ({ id, f, pinnedId }) => {
		const title: string = '';
		return {
			id,
			title,
			align: 'center',
			className: 'sticky mobile',
			renderComplexCell: (datum) => (
				<CrewAvatarCell
					crew={datum as CrewMember}
					pinned={!!f.pin_mode && datum.id === pinnedId}
				/>
			),
			exports: []
		};
	},
	/* Crew [Mobile] */
	'_sticky_mobile_name': ({ id, t }) => {
		const title: string = t('base.crew');
		return {
			id,
			title,
			align: 'center',
			className: 'mobile',
			sortField: { id: 'name', title, stringValue: true },
			renderCell: (datum) => <CrewName crew={datum as CrewMember} />
		};
	}
};

export const StickySchemas: IDefinedSchemas = {
	columns: StickyColumns
};

type CrewCellProps = {
	crew: CrewMember;
	pinned?: boolean;
};

const CrewDesktopCell = (props: CrewCellProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;
	const { crew, pinned } = props;

	const borderColor: string = CONFIG.RARITIES[crew.max_rarity].color;
	const gradientRGB: string = CONFIG.RARITIES[crew.max_rarity].rgb.replace(', 1)', ', 0.1)');
	const style: React.CSSProperties = {
		borderLeft: `2px solid ${borderColor ?? ''}`,
		backgroundImage: `linear-gradient(to left, ${gradientRGB}, rgba(127,127,127,0))`,
		minWidth: '18em'
	};
	return (
		<Table.Cell key='desktop-crew'
			className='sticky rare desktop'
			style={style}
		>
			{pinned && <PinLabel rarity={crew.max_rarity} />}
			<div style={{ display: 'flex', columnGap: '1em', alignItems: 'center' }}>
				<div>
					<CrewTarget targetGroup='rosterPresenter' inputItem={crew}>
						<img width={48} src={`${process.env.VITE_ASSETS_URL}${crew.imageUrlPortrait}`} />
					</CrewTarget>
				</div>
				<div>
					<div>
						<span style={{ fontWeight: 'bolder', fontSize: '1.25em' }}>
							<Link to={`/crew/${crew.symbol}/`}>{crew.name}</Link>
						</span>
					</div>
					{playerData && (
						<div style={{ margin: '.25em 0 1em' }}>
							<CrewOwnedRarities crew={crew} label />
						</div>
					)}
				</div>
			</div>
		</Table.Cell>
	);
};

const CrewAvatarCell = (props: CrewCellProps) => {
	const { crew, pinned } = props;

	const borderColor: string = CONFIG.RARITIES[crew.max_rarity].color;
	const gradientRGB: string = CONFIG.RARITIES[crew.max_rarity].rgb.replace(', 1)', ', 0.1)');
	const style: React.CSSProperties = {
		borderLeft: `2px solid ${borderColor ?? ''}`,
		backgroundImage: `linear-gradient(to left, ${gradientRGB}, rgba(127,127,127,0))`
	};

	return (
		<Table.Cell key='mobile-avatar'
			textAlign='center'
			className='sticky rare mobile'
			style={style}
		>
			{pinned && <PinLabel rarity={crew.max_rarity} />}
			<Popup
				content={renderContent()}
				trigger={renderTrigger()}
				mouseEnterDelay={500}
			/>
		</Table.Cell>
	);

	function renderContent(): React.ReactNode {
		return (
			<span style={{ fontWeight: 'bolder', fontSize: '1.1em' }}>
				{crew.name}
			</span>
		);
	}

	function renderTrigger(): React.ReactNode {
		return (
			<div>
				<img width={48} src={`${process.env.VITE_ASSETS_URL}${crew.imageUrlPortrait}`} />
			</div>
		);
	}
};

const CrewName = (props: CrewCellProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;
	const { crew } = props;

	return (
		<div>
			<div>
				<span style={{ fontWeight: 'bolder', fontSize: '1.25em' }}>
					<Link to={`/crew/${crew.symbol}/`}>{crew.name}</Link>
				</span>
			</div>
			{playerData && (
				<div style={{ margin: '.25em 0 1em' }}>
					<CrewOwnedRarities crew={crew} label />
				</div>
			)}
		</div>
	);
};

type PinLabelProps = {
	rarity: number;
};

const PinLabel = (props: PinLabelProps) => {
	const { rarity } = props;
	const borderColor: string = CONFIG.RARITIES[rarity].color;
	return (
		<Label
			corner='right'
			style={{ borderColor }}
		>
			<Icon name='pin' color='black' />
		</Label>
	);
};

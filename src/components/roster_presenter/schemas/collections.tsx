import React from 'react';
import {
	Label,
	Table
} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';
import { CryoCollection } from '../../../model/player';
import { GlobalContext } from '../../../context/globalcontext';

import { IColumnSchemas, IDefinedSchemas } from '../model';

const CollectionColumns: IColumnSchemas = {
	/* Collections */
	'collections': (context) => {
		const { id, t } = context;
		const title: string = t('base.collections');
		return {
			id,
			title,
			align: 'center',
			sortField: { id: 'collections.length', title, firstSort: 'descending' },
			renderCell: (datum) => <CollectionsList crew={datum as CrewMember} />
		}
	},
	/* Collections [Count] */
	'collections.length': (context) => {
		const { id, t } = context;
		const title: string = t('base.collections');
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, firstSort: 'descending' }
		}
	}
};

export const CollectionSchemas: IDefinedSchemas = {
	columns: CollectionColumns
};

type CollectionsListProps = {
	crew: CrewMember;
};

const CollectionsList = (props: CollectionsListProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;
	const { crew } = props;

	const crewCollections = React.useMemo<CryoCollection[]>(() => {
		const collectionIds: number[] = crew.collection_ids.map(id => parseFloat(id));
		if (playerData) {
			return playerData.player.character.cryo_collections.filter(collection =>
				collection.type_id && collectionIds.includes(collection.type_id)
			).sort((a, b) => {
				if (a.milestone.goal === 'n/a' && b.milestone.goal === 'n/a')
					return a.name.localeCompare(b.name);
				else if (a.milestone.goal === 'n/a')
					return -1;
				else if (b.milestone.goal === 'n/a')
					return 1;
				const aNeeded: number = a.milestone.goal - (a.progress !== 'n/a' ? a.progress : 0);
				const bNeeded: number = b.milestone.goal - (b.progress !== 'n/a' ? b.progress : 0);
				return aNeeded - bNeeded;
			});
		}
		return (globalContext.core.collections.filter(collection =>
			collectionIds.includes(Number(collection.id))
		) as CryoCollection[]).sort((a, b) => a.name.localeCompare(b.name));
	}, [playerData]);

	if (playerData) return renderTable();
	return (
		<Label.Group style={{ gap: '.5em' }}>
			{crewCollections.map(collection => (
				<Label key={collection.id}>
					{collection.name}
				</Label>
			))}
		</Label.Group>
	);

	function renderTable(): React.ReactNode {
		return (
			<Table compact singleLine unstackable size='small'>
				<Table.Body>
					{crewCollections.map(collection => renderRow(collection))}
				</Table.Body>
			</Table>
		);
	}

	function renderRow(collection: CryoCollection): React.ReactNode {
		return (
			<Table.Row key={collection.id}>
				<Table.Cell>
					<span style={{ whiteSpace: 'nowrap '}}>
						{collection.name}
					</span>
				</Table.Cell>
				<Table.Cell textAlign='right'>
					<span style={{ whiteSpace: 'nowrap '}}>
						{collection.progress} / {collection.milestone.goal}
					</span>
				</Table.Cell>
			</Table.Row>
		);
	}
};

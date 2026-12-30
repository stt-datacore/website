import React from 'react';

import { IStoredData, IStoredPrefs } from '../model/storage';

import { DataProviderProperties } from './datacontext';
import { GlobalContext } from './globalcontext';

import { useStateWithStorage } from '../utils/storage';

import { DEFAULT_USER_PREFS, DEFAULT_USER_DATA } from '../components/behold/prefsdefaults';

type TStoreType = 'data' | 'prefs';

export interface IStorageContext {
	initialized: boolean;
	data: IStoredData;
	getData: <T>(dataKey: string) => T;
	setData: <T>(dataKey: string, dataValue: T) => void;
	deleteAllData: () => void;
	prefs: IStoredPrefs;
	getPref: <T>(prefKey: string) => T;
	setPref: <T>(prefKey: string, prefValue: T) => void;
	deleteAllPrefs: () => void;
}

interface IGenericStore {
	[key: string]: any;
}

export const StorageContext = React.createContext<IStorageContext>({} as IStorageContext);

export const StorageProvider = (props: DataProviderProperties) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;
	if (playerData) {
		return (
			<PlayerStorage
				dbid={`${playerData.player.dbid}`}
				children={props.children}
			/>
		);
	}
	return (
		<NonPlayerStorage
			children={props.children}
		/>
	);
};

interface PlayerStorageProps extends DataProviderProperties {
	dbid: string;
}

const PlayerStorage = (props: PlayerStorageProps) => {
	const { children } = props;

	const [storesInitialized, setStoresInitialized] = React.useState<Set<string>>(new Set<string>());
	const [data, setData] = useStateWithStorage<IStoredData>(
		`${props.dbid}/data`,
		DEFAULT_USER_DATA,
		{
			rememberForever: true,
			onInitialize: () => initializeStore('data'),
			compress: true
		}
	);
	const [prefs, setPrefs] = useStateWithStorage<IStoredPrefs>(
		`${props.dbid}/prefs`,
		DEFAULT_USER_PREFS,
		{
			rememberForever: true,
			onInitialize: () => initializeStore('prefs'),
			compress: true
		}
	);

	return (
		<StorageMain
			children={children}
			initialized={storesInitialized.size === 2}
			data={data}
			setData={setData}
			prefs={prefs}
			setPrefs={setPrefs}
		/>
	);

	function initializeStore(storeType: TStoreType): void {
		setStoresInitialized(ready => {
			ready.add(storeType);
			return new Set<string>(ready);
		});
	}
};

const NonPlayerStorage = (props: DataProviderProperties) => {
	const { children } = props;

	const [data, setData] = useStateWithStorage<IStoredData>('userdata', DEFAULT_USER_DATA);
	const [prefs, setPrefs] = useStateWithStorage<IStoredPrefs>('userprefs', DEFAULT_USER_PREFS);

	return (
		<StorageMain
			children={children}
			initialized={true}
			data={data}
			setData={setData}
			prefs={prefs}
			setPrefs={setPrefs}
		/>
	);
};

interface StorageMainProps extends DataProviderProperties {
	initialized: boolean;
	data: IStoredData;
	setData: React.Dispatch<React.SetStateAction<IStoredData>>;
	prefs: IStoredPrefs;
	setPrefs: React.Dispatch<React.SetStateAction<IStoredPrefs>>;
}

const StorageMain = (props: StorageMainProps) => {
	const { children, initialized, prefs, setPrefs, data, setData } = props;

	const providerValue: IStorageContext = {
		initialized,
		data,
		getData: (dataKey) => getStoredItemOrDefault(dataKey, 'data'),
		setData: (dataKey, dataValue) => updateStore(dataKey, dataValue, 'data'),
		deleteAllData,
		prefs,
		getPref: (prefKey) => getStoredItemOrDefault(prefKey, 'prefs'),
		setPref: (prefKey, prefValue) => updateStore(prefKey, prefValue, 'prefs'),
		deleteAllPrefs
	};

	return (
		<StorageContext.Provider value={providerValue}>
			{children}
		</StorageContext.Provider>
	);

	function getStoredItemOrDefault<T>(itemKey: string, storeType: TStoreType): T {
		// Return stored item if it exists in store
		let storedItem: any = getStoredItem(itemKey, storeType === 'data' ? data : prefs);
		if (storedItem !== undefined) return storedItem;

		// Otherwise return default
		const defaults: IStoredData | IStoredPrefs = storeType === 'data' ? DEFAULT_USER_DATA : DEFAULT_USER_PREFS;
		return getStoredItem(itemKey, defaults);
	}

	function updateStore<T>(itemKey: string, itemValue: T, storeType: TStoreType): void {
		if (itemKey === '') {
			console.warn(`Item key not specified. No work done.`);
			return;
		}
		if (itemValue === undefined) {
			console.warn(`Item "${itemKey}" cannot have an undefined value. No work done.`);
			return;
		}

		const propNames: string[] = itemKey.split('.');

		let propName: string | undefined;
		let updatedStore: IGenericStore | undefined;

		while (propName = propNames.pop()) {
			const parentName: string = propNames.join('.');
			const parentPrefs: IGenericStore | undefined = parentName !== ''
				? getStoredItem(parentName, storeType === 'data' ? data : prefs)
				: {};
			updatedStore = {
				...parentPrefs,
				[propName]: updatedStore ?? itemValue
			};
		}

		if (storeType === 'data') {
			setData(prevData => {
				return {
					...prevData,
					...updatedStore
				};
			});
			return;
		}
		setPrefs(prevPrefs => {
			return {
				...prevPrefs,
				...updatedStore
			};
		});
	}

	function getStoredItem(itemKey: string, store: IStoredData | IStoredPrefs): any {
		const storedItem: any = itemKey.split('.').reduce((prev, curr) =>
			prev?.hasOwnProperty(curr) ? prev[curr] : undefined,
			store
		);
		return storedItem;
	}

	function deleteAllData(): void {
		setData(DEFAULT_USER_DATA);
	}

	function deleteAllPrefs(): void {
		setPrefs(DEFAULT_USER_PREFS);
	}
};

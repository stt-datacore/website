import * as lz from 'lz-string';
import React from 'react';
import { Container, Dropdown, Icon, Menu, SemanticICONS } from 'semantic-ui-react';
import { v4 } from 'uuid';
import { IEphemeralData } from '../../context/playercontext';
import { ISM_ID, PlayerData } from '../../model/player';
import { CiteInventory, getOwnedCites } from '../../utils/collectionutils';
import { getChrons } from '../../utils/playerutils';
import { NavigateFunction } from 'react-router-dom';

export const MaxMenuItems = 5;
export const MaxMobileItems = 4;

export const DefaultOpts = ['crew', 'behold', 'gauntlet', 'voyage', 'fbb'] as string[];
export const DefaultOptsMobile = ['crew', 'gauntlet', 'voyage', 'fbb'] as string[];

export interface TrackedEnergy {
    money: number,
    premium_purchasable: number,
    honor: number,
    premium_earnable: number,
    shuttle_rental_tokens: number,
    chrons: number,
    ism: number,
    conquest_tokens: number
}

export interface AllEnergy extends TrackedEnergy {
    quantum: number | undefined,
    valor: number | undefined,
    ownedCites: CiteInventory[],
    cadet: number,
    pvp: number,
    supplyKit: number;
}

export interface EnergyLogEntry {
    timestamp: Date;
    energy: TrackedEnergy;
    remote?: boolean;
};

export interface RemoteEnergyLogEntry extends EnergyLogEntry {
    dbid?: number;
    resources?: TrackedEnergy;
}

export type EnergyLog = { [ dbid: string ]: EnergyLogEntry[] };

export interface IEnergyLogContext {
    enabled: boolean;
    setEnabled: (value: boolean) => void;
    remoteEnabled: boolean;
    setRemoteEnabled: (value: boolean) => void;
    log: EnergyLog;
    setLog: (value: EnergyLog) => void;
    clearLog: () => void;
    updateRemote: (entries: EnergyLogEntry[]) => Promise<any>;
    searchRemote: (startDate?: Date, endDate?: Date) => Promise<EnergyLogEntry[] | undefined>
    energyUpdated: boolean,
    energyUpdating: boolean,
    setEnergyUpdated: (value: boolean) => void;
}

const energyLogDefaults = {
    enabled: false,
    remoteEnabled: false,
    log: {},
    setLog: () => false,
    setEnabled: () => false,
    clearLog: () => false,
    setRemoteEnabled: () => false,
    updateRemote: (() => false) as any,
    searchRemote: (() => false) as any,
    energyUpdated: false,
    setEnergyUpdated: () => false,
    energyUpdating: false
} as IEnergyLogContext;

export const EnergyLogContext = React.createContext(energyLogDefaults);

export interface NavItem {
	title?: string | React.ReactNode,
    textTitle?: string,
	link?: string,
	tooltip?: string,
	src?: string,
	right?: boolean;
	icon?: SemanticICONS;
	subMenu?: NavItem[];
	checkVisible?: (data: NavItem) => boolean;
	customAction?: (e: Event, data: NavItem) => void;
	customRender?: (data: NavItem) => React.ReactNode;
    sidebarRole?: 'item' | 'heading' | 'separator';
    optionKey?: string;
}

export const renderColumnsMenu = (menu: NavItem, navigate: NavigateFunction, columns: number = 2) => {
    return (
        <Dropdown key={v4()} text={menu.title as string} item simple direction='left'>
            {menu.subMenu && (
                <Menu>
                    <Container fluid>
                        <div style={{ columns, columnGap: '1px' }}>
                            {menu.subMenu.map(item => renderColumnsSubmenuItem(item, navigate))}
                        </div>
                    </Container>
                </Menu>
            )}
        </Dropdown>
    );
};

// Similar to renderSubmenuItem, with tweaks to look better in columns
//	Only used by renderColumnsMenu
const renderColumnsSubmenuItem = ((item: NavItem, navigate: NavigateFunction) => {
    // Set border to 0 to avoid weird shifting when hovering over some items
    return (
        <Menu.Item key={v4()} onClick={(e) => item.link && navigate(item.link)}
            style={{border:"0"}}
        >
            <div style={{
                display:"flex",
                flexDirection: "row",
                textAlign: "left",
                padding: "0.25em",
                lineHeight:"1.45em",
                alignItems: "center",
                columnGap: ".5em",
            }}>
                {!!item.src && <img src={item.src} style={{height:'36px'}} alt={item.tooltip ?? item.textTitle ?? (typeof item.title === 'string' ? item.title : '')} />}
                {item.title}
            </div>
        </Menu.Item>
    );
});

export const renderSubmenuItem = (item: NavItem, navigate: NavigateFunction, title?: string, asDropdown?: boolean) => {
    //const menuKey = title?.toLowerCase().replace(/[^a-z0-9_]/g, '') ?? v4();
    if (asDropdown) {
        return (
            <Dropdown.Item key={v4()} onClick={(e) => item.customAction ? item.customAction(e.nativeEvent, item) : navigate(item.link ?? '')}
            >
                <div style={{display: 'flex', flexDirection: 'row', alignItems: "center"}}>
                    {!!item.src && <div style={{width:"36px"}}><img src={item.src} style={{height:'24px', margin: "0.5em", padding: 0}} alt={item.tooltip ?? item.textTitle ?? (typeof item.title === 'string' ? item.title : '')} /></div>}
                    {item.title}
                    {!!item.subMenu?.length && <>
                        <div style={{marginLeft: '1em'}}>
                            {item.subMenu?.map((sub) => {
                                return renderSubmenuItem(sub, navigate);
                            })}
                       </div>
                    </>}
                </div>
            </Dropdown.Item>
        )
    }

    return (
        <Menu.Item fitted="horizontally" key={v4()} onClick={(e) => item.customAction ? item.customAction(e.nativeEvent, item) : (item.link ? navigate(item.link ?? '') : null)}
            style={{borderRadius:"6px", paddingLeft:"0.5em", paddingRight:"0.5em"}}
            >
            <>
            <div style={{
                display:"flex",
                flexDirection: "row",
                textAlign: "left",
                padding: "0.25em",
                lineHeight:"1.45em",
                alignItems: "center",
                justifyContent: "flex-start"
            }}>
                {!!item.src && <div style={{width:"36px", marginRight: "1em"}}><img src={item.src} style={{height:'24px', margin: "0.5em", padding: 0}} alt={item.tooltip ?? item.textTitle ?? (typeof item.title === 'string' ? item.title : '')} /></div>}
                {item.title}
            </div>
            {!!item.subMenu?.length && <>
                    <div style={{marginLeft: '1em'}}>
                        {item.subMenu?.map((sub) => {
                            return renderSubmenuItem(sub, navigate);
                        })}
                    </div>
                </>}
            </>
        </Menu.Item>
    )
}

function formatItem(page: NavItem, style?: React.CSSProperties) {
    if (page.sidebarRole === 'separator') {
        return <hr style={{color:"#777"}} />
    }
    return (
        <div title={page.tooltip ?? page.textTitle ?? (typeof page.title === 'string' ? page.title : '')}
            style={{
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'row',
                alignItems: "center",
                justifyContent: 'center',
                width: '100%',
                margin: 0,
                padding: 0,
                ...style
                }}>
            {(!!page.src || !!page.icon) && <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '48px !important'}}>
                {page.src && <img style={{height:'32px', width: '32px', margin: "0.5em", padding: 0}} alt={page.tooltip ?? page.textTitle ?? (typeof page.title === 'string' ? page.title : '')} src={page.src} />}
                {page.icon && <Icon name={page.icon} size={'large'} style={{ margin: 0, padding: 0, marginLeft: "-0.75em", marginRight: "-0.75em"}} />}
            </div>}
            {page.title && <div style={{textAlign:'left', width: "100%", margin: 0}}>{page.title}</div>}
        </div>
    )
}

export const createSubMenu = (title: string | React.ReactNode | undefined, children: NavItem[], navigate: NavigateFunction, verticalLayout: boolean = false, page?: NavItem, recursed?: boolean) => {
    //const menuKey = title.toLowerCase().replace(/[^a-z0-9_]/g, '') ?? v4();
    const header = typeof title === 'string' ? undefined : title;
    const text = typeof title === 'string' ? title : undefined;

    if (verticalLayout) {
        return (
            <React.Fragment key={v4()}>
            {<h3 style={{marginTop:"0.75em"}}>{header ?? text}<hr/></h3>}
            {children.map(item => item.customRender ? item.customRender(item) : (renderSubmenuItem(item, navigate)))}
            </React.Fragment>
        );
    } else {
        return (<div key={v4()}>
            <Dropdown
                key={v4()}
                item
                text={page ? undefined : text}
                simple
                style={{display: 'flex', flexDirection: page ? 'row-reverse' : 'row', alignItems: 'center'}}>
                <>
                {!!page && formatItem(page)}
                <Dropdown.Menu style={{left: recursed ? "6em" : undefined}}>
                    {children.map(item => {
                        if (item.customRender) return item.customRender(item);
                        return (!!item.subMenu?.length && createSubMenu(item.title, item.subMenu, navigate, verticalLayout, item, true) ||
                            <Dropdown.Item disabled={item.sidebarRole === 'separator'} icon={item.icon} key={v4()} onClick={(e) => item?.customAction ? item.customAction(e.nativeEvent, item) : navigate(item.link ?? '')}>
                                {formatItem(item)}
                            </Dropdown.Item>
                        )
                    })}
                </Dropdown.Menu>
                </>
            </Dropdown>
            </div>
        );
    }
};

export function drawMenuItem(page: NavItem, navigate: NavigateFunction, idx?: number, dropdown?: boolean) {
    //const menuKey = page.title?.toLowerCase().replace(/[^a-z0-9_]/g, '') ?? page.tooltip?.toLowerCase().replace(/[^a-z0-9_]/g, '') ?? v4();
    return (!!page.subMenu?.length && createSubMenu(page.title ?? '', page.subMenu, navigate, dropdown, page) ||
        <Menu.Item disabled={page.sidebarRole === 'separator'} key={v4()} style={{ padding: (!!page.src && !page.title) ? "0 0.5em" : "0 1.25em", height: "48px" }} className='link item'  onClick={(e) => page.customAction ? page.customAction(e.nativeEvent, page) : navigate(page.link ?? '')}>
            {formatItem(page)}
        </Menu.Item>)
}

export function getAllOptions(menu: NavItem[], current?: NavItem[]) {
    let output = current ?? [] as NavItem[];
    for (let item of menu) {
        if (item.subMenu) {
            for (let sub of item.subMenu) {
                if (sub.subMenu) {
                    output = getAllOptions(sub.subMenu, output)
                }
                else if (!!sub.optionKey && (!!sub.icon || !!sub.src)) {
                    output.push(sub);
                }
            }
        }
        else if (!!item.optionKey && (!!item.icon || !!item.src)) {
            output.push(item);
        }
    }
    return [ ...new Set(output)];
}

export function settingsToPermalink(options: string[], mobileoptions: string[]) {

    let opt = JSON.stringify([ options, mobileoptions ]);
    let b64 = lz.compressToBase64(opt);
    if (typeof document !== 'undefined') {
        return document.location.origin + "?pmc=" + b64;
    }
    else {
        return "?pmc=" + b64;
    }
}

export function parsePermalink(value: string): string[][] | undefined {
    try {
        let rev = lz.decompressFromBase64(value);
        let opt = JSON.parse(rev);
        if ("length" in opt && opt.length && "length" in opt[0]) return opt;
    }
    catch (e: any) {
        console.error(e);
    }
    return undefined;
}

export function getAllEnergy(playerData: PlayerData, ephemeral: IEphemeralData): AllEnergy {
    const { money, premium_purchasable, honor, premium_earnable, shuttle_rental_tokens } = playerData.player;

    const chrons = getChrons(playerData);
    const ism = playerData?.forte_root.items.find(f => f.id === ISM_ID)?.quantity ?? 0;
    const quantum = playerData.crew_crafting_root?.energy?.quantity;
    const valor = ephemeral?.fleetBossBattlesRoot?.fleet_boss_battles_energy?.quantity;
    const ownedCites = getOwnedCites(playerData?.player.character.items ?? [], false);
    const cadet = playerData?.player.character.cadet_tickets?.current ?? 0;
    const pvp = playerData?.player.character.pvp_tickets?.current ?? 0;
    const supplyKit = ephemeral?.stimpack?.energy_discount ?? 0;
    const conquest_tokens = ephemeral?.seasonalEventShop?.conquest_tokens_balance ?? 0;

    return {
        money,
        premium_purchasable,
        honor,
        premium_earnable,
        shuttle_rental_tokens,
        chrons,
        ism,
        quantum,
        valor,
        ownedCites,
        cadet,
        pvp,
        supplyKit,
        conquest_tokens
    }
}


export type MajorPhaseKey = 'onePhase' | 'twoPhase' | 'threePhase' | 'champion';

export interface MajorTeamSeed {
    id: number;
    name: string;
    logo: string;
}

export interface MajorPhaseSeed {
    id: number;
    phase: MajorPhaseKey;
    matchesName: string;
    matchesImg: string;
    matchesLocation: string;
    level: string;
    startTime: string;
    endTime: string;
    predictStartTime: string;
    predictEndTime: string;
}

const publicAsset = (file: string) => `${import.meta.env.BASE_URL}major/singapore-2026/${file}`;

const team = (id: number, name: string, file: string): MajorTeamSeed => ({
    id,
    name,
    logo: publicAsset(`teams/${file}.png`),
});

const stageOneTeams: MajorTeamSeed[] = [
    team(145, 'PVISION', 'pvision'),
    team(146, 'Liquid', 'liquid'),
    team(147, 'NIP', 'nip'),
    team(148, 'HEROIC', 'heroic'),
    team(149, 'FaZe', 'faze'),
    team(150, '100 Thieves', '100t'),
    team(151, 'Eternal Fire', 'eternal-fire'),
    team(152, 'M80', 'm80'),
    team(153, '9z', '9z'),
    team(154, 'DENDELE', 'dendele'),
    team(155, 'Imperial', 'imperial'),
    team(156, 'Wildcard', 'wildcard'),
    team(157, 'GOSH', 'gosh'),
    team(158, 'FlyQuest', 'flyquest'),
    team(159, 'Chinggis Warriors', 'chinggis'),
    team(160, 'Lynn Vision', 'lynn-vision'),
];

const stageTwoInvites: MajorTeamSeed[] = [
    team(177, 'FUT', 'fut'),
    team(178, 'The MongolZ', 'mongolz'),
    team(179, 'Nemiga', 'nemiga'),
    team(180, 'NAVI', 'navi'),
    team(181, 'G2', 'g2'),
    team(182, 'THE ONE', 'the-one'),
    team(183, 'Astralis', 'astralis'),
    team(184, 'MIBR', 'mibr'),
];

const stageThreeInvites: MajorTeamSeed[] = [
    team(185, 'MOUZ', 'mouz'),
    team(186, 'Vitality', 'vitality'),
    team(187, 'FURIA', 'furia'),
    team(188, 'Aurora', 'aurora'),
    team(189, 'Spirit', 'spirit'),
    team(190, 'BB Team', 'bb'),
    team(191, 'Falcons', 'falcons'),
    team(192, 'Legacy', 'legacy'),
];

const allTeams = [...stageOneTeams, ...stageTwoInvites, ...stageThreeInvites];
const championTeams = allTeams.map((item, index) => ({ ...item, id: 161 + index }));
const common = {
    matchesName: '新加坡 Major 2026',
    matchesImg: publicAsset('logo.png'),
    matchesLocation: '新加坡 - 新加坡',
    level: 'S+',
    startTime: '2026-11-24T12:00:00+08:00',
    endTime: '2026-12-13T23:59:00+08:00',
};

export const SINGAPORE_MAJOR_2026: MajorPhaseSeed[] = [
    {
        ...common,
        id: 222238,
        phase: 'onePhase',
        predictStartTime: '2026-11-18T00:00:00+08:00',
        predictEndTime: '2026-11-24T11:30:00+08:00',
    },
    {
        ...common,
        id: 222239,
        phase: 'champion',
        predictStartTime: '2026-11-18T00:00:00+08:00',
        predictEndTime: '2026-12-10T11:00:00+08:00',
    },
];

export const SINGAPORE_MAJOR_TEAM_POOLS: Partial<Record<MajorPhaseKey, MajorTeamSeed[]>> = {
    onePhase: stageOneTeams,
    champion: championTeams,
};

export const SINGAPORE_MAJOR_FALLBACK_FROM = new Date('2026-11-18T00:00:00+08:00');
export const SINGAPORE_MAJOR_FALLBACK_UNTIL = new Date('2026-12-14T00:00:00+08:00');

export interface DnaSlotV6 {
    type: string;
    value: string;
    startIndex: number;
    endIndex: number;
}

export interface MemeNodeV6 {
    id: number;
    text: string;
    submitTime?: string;
    normalizedText?: string;
    fixedParts?: string[];
    slots?: DnaSlotV6[];
    keywords?: string[];
    anchors?: string[];
    template?: string;
    sentenceSkeleton?: string;
    fingerprint?: string;
    pinyinKey?: string;
    pinyinSkeleton?: string;
    ageDays?: number;
    cnt?: number;
    likes?: number;
    stage?: string;
}

export interface DnaBreakdownV6 {
    totalScore: number;
    templateScore: number;
    structureScore: number;
    fixedPartScore: number;
    slotPatternScore: number;
    phoneticScore?: number;
    sharedAnchors?: string[];
    slotReplacements?: string[];
}

export type MemeRelationTypeV6 =
    | 'DERIVED_FROM'
    | 'PARENT_OF'
    | 'SAME_TEMPLATE'
    | 'VARIANT_OF'
    | 'HIGHLY_SIMILAR'
    | 'INFERRED_ORIGIN'
    | 'PHONETIC_PUN'
    | 'EXTENDED_DERIVATION'
    | string;

export interface MemeEdgeV6 {
    sourceId: number;
    targetId: number;
    relationType: MemeRelationTypeV6;
    relationLabel?: string;
    score: number;
    breakdown?: DnaBreakdownV6;
}

export interface MemeGraphV6 {
    center: MemeNodeV6;
    nodes: MemeNodeV6[];
    edges: MemeEdgeV6[];
}

export interface MemeEvolutionGraphV6 {
    center: MemeNodeV6;
    nodes: MemeNodeV6[];
    edges: MemeEdgeV6[];
    ancestors: MemeNodeV6[];
    descendants: MemeNodeV6[];
    truncated?: boolean;
    isInferred?: boolean;
    analysisMessage?: string;
}

export interface MutationTagInfo {
    label: string;
    icon: string;
    color: string;
    desc: string;
    highlight?: string;
}

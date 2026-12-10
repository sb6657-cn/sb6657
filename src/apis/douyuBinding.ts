import httpInstance from '@/apis/httpInstance';

export interface DouyuClaim {
    code: string;
    ticket: string;
    roomId: number;
    expiresIn: number;
}

export interface DouyuClaimStatus {
    state: 'pending' | 'verified' | 'expired';
    uid?: string;
    nickname?: string;
    avatarUrl?: string;
    badgeLevel?: number;
}

export interface DouyuAccount {
    uid?: string;
    nickname?: string;
    avatarUrl?: string;
    badgeLevel?: number;
}

export const DEFAULT_DOUYU_BINDING_ROOM_ID = 6104705;

export function getDouyuRoomUrl(roomId: number = DEFAULT_DOUYU_BINDING_ROOM_ID): string {
    return `https://www.douyu.com/${roomId || DEFAULT_DOUYU_BINDING_ROOM_ID}`;
}

export const douyuBindingApi = {
    startRegistration: () => httpInstance.post<DouyuClaim>('/douyu-binding/register/start'),
    registrationStatus: (ticket: string) => httpInstance.post<DouyuClaimStatus>('/douyu-binding/register/status', { ticket }),
    getAccount: () => httpInstance.get<DouyuAccount>('/douyu-binding/account'),
    startAccount: (force = false) =>
        httpInstance.post<DouyuClaim>('/douyu-binding/account/start', force ? { force: true } : undefined),
    accountStatus: (ticket: string) => httpInstance.post<DouyuClaimStatus>('/douyu-binding/account/status', { ticket }),
    confirmAccount: (ticket: string) => httpInstance.post('/douyu-binding/account/confirm', { ticket }),
};

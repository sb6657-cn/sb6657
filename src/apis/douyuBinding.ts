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
}

export interface DouyuAccount {
    uid?: string;
    nickname?: string;
}

export const douyuBindingApi = {
    startRegistration: () => httpInstance.post<DouyuClaim>('/douyu-binding/register/start'),
    registrationStatus: (ticket: string) => httpInstance.post<DouyuClaimStatus>('/douyu-binding/register/status', { ticket }),
    getAccount: () => httpInstance.get<DouyuAccount>('/douyu-binding/account'),
    startAccount: () => httpInstance.post<DouyuClaim>('/douyu-binding/account/start'),
    accountStatus: (ticket: string) => httpInstance.post<DouyuClaimStatus>('/douyu-binding/account/status', { ticket }),
    confirmAccount: (ticket: string) => httpInstance.post('/douyu-binding/account/confirm', { ticket }),
};

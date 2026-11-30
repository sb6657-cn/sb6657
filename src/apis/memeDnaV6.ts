import { get, post } from '@/apis/httpInstance';
import { API } from '@/constants/backend';
import type { MemeGraphV6, MemeEvolutionGraphV6, MemeNodeV6 } from '@/types/memeDnaV6';

export function getMemeDnaGraphV6(memeId: number) {
    return get<MemeGraphV6>(`${API.DNA_RELATIONS_V6}/${memeId}`);
}

export function getMemeDnaEvolutionV6(memeId: number) {
    return get<MemeEvolutionGraphV6>(`${API.DNA_RELATIONS_V6}/${memeId}/evolution`);
}

export function analyzeMemeDnaV6(text: string) {
    return post<any, any>({ url: `${API.DNA_RELATIONS_V6}/analyze`, data: { text } });
}

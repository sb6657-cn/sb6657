export const prizes = ['年度最具发展力奖', '年度最具串子奖', '年度最具影响力奖', '年度最幽默奖', '年度最具公式奖', '年度最具哲学奖'];

type Id = number | string;
export interface Entry {
    barrage: string;
    barrageId?: Id;
    barrage_id?: Id;
    id?: Id;
    awards?: string;
    pickCnt?: number;
}

export function entryId(row: Entry) {
    return row.barrageId ?? row.id ?? row.barrage_id;
}

export function readBallot(year: number) {
    const key = year + '-pickCnt-stage3';
    const slots = prizes.map((name, i) => {
        const id = year + '-' + (i + 1);
        const used = localStorage.getItem(id) === '1';
        return { id, name, used, text: used ? localStorage.getItem(id + '-barrage') : null };
    });
    const available = slots.filter((slot) => !slot.used).length;
    const left = Math.max(0, Math.min(available, Number(localStorage.getItem(key) ?? available)));
    return { key, slots, left };
}

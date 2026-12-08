// World Tour: one checkpoint sprint per existing world, with local best times.
export const STAGES = Object.freeze([
    Object.freeze({ id: 'neo_tazader', name: '01 • Midnight Rush', description: 'NEO CITY — neon-lit urban sprint' }),
    Object.freeze({ id: 'chiang_tung', name: '02 • Mountain Ascent', description: 'MOUNTAIN PASS — technical highland roads' }),
    Object.freeze({ id: 'curitiba', name: '03 • Coastal Velocity', description: 'COASTAL HIGHWAY — high-speed sprint' }),
    Object.freeze({ id: 'nantwich', name: '04 • Final Run', description: 'COUNTRYSIDE — narrow rural roads' })
]);
const STORAGE_KEY = 'apex.worldTour.v1';
export function readTour(storage) {
    try {
        const raw = JSON.parse(storage?.getItem(STORAGE_KEY) || '{}');
        const times = {};
        for (const stage of STAGES) {
            const value = raw?.[stage.id];
            if (Number.isFinite(value) && value > 0) times[stage.id] = value;
        }
        return times;
    } catch (_) { return {}; }
}
export function isUnlocked(index, times) {
    return Number.isInteger(index) && index >= 0 && index < STAGES.length &&
        STAGES.slice(0, index).every(stage => Number.isFinite(times[stage.id]) && times[stage.id] > 0);
}
export function recordResult(times, id, seconds, storage) {
    const index = STAGES.findIndex(stage => stage.id === id);
    if (!isUnlocked(index, times) || !Number.isFinite(seconds) || seconds <= 0) return times;
    const previous = times[id];
    const next = { ...times, [id]: Number.isFinite(previous) ? Math.min(previous, seconds) : seconds };
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(next)); } catch (_) {}
    return next;
}
export function makeStageEvent(index, baseEvent) {
    const stage = STAGES[index];
    if (!stage || !baseEvent?.checkpoints?.length) throw new Error('World Tour stage is not available');
    return { ...baseEvent, id: 'tour_' + stage.id, name: stage.name, laps: 1, tourStage: stage.id };
}

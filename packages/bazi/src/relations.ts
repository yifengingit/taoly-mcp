import { GAN, ZHI, type Read, type RuleFor } from './relations-data';
import type { GanZhi, Reach, Slot } from './relations-types';

/** 参与匹配的一个干支和它的位置。 */
export interface Member { slot: Slot; ganZhi: GanZhi }

const NATAL_INDEX = { year: 0, month: 1, day: 2, hour: 3 } as const;
const REACH: readonly Reach[] = ['紧贴', '隔一柱', '隔两柱'];
const CHARS_FIELD = { gan: 'gans', zhi: 'zhis', ganZhi: 'ganZhis' } as const satisfies Record<Read, string>;

/** lunar-typescript 给的是字符串；在进入关系表之前确认它是一个干支。 */
export function asGanZhi(value: string): GanZhi {
  if (value.length !== 2 || !GAN.includes(value[0]) || !ZHI.includes(value[1])) throw new Error(`Not a 干支: ${value}`);
  return value as GanZhi;
}

function slotKey(slot: Slot): string {
  switch (slot.at) {
    case 'natal': return slot.pos;
    case 'daYun': return `daYun${slot.index}`;
    case 'liuNian': return `liuNian${slot.year}`;
    default: return slot.at;
  }
}

const relationId = (kind: string, slots: readonly Slot[]) => `${kind}:${slots.map(slotKey).join('+')}`;

function reachOf(slots: readonly Slot[]): Reach {
  const indexes = slots.map(slot => (slot.at === 'natal' ? NATAL_INDEX[slot.pos] : undefined));
  if (indexes.some(i => i === undefined)) return '不论远近';
  const sorted = (indexes as number[]).sort((a, b) => a - b);
  return REACH[sorted[sorted.length - 1] - sorted[0] - (slots.length - 1)];
}

function* combinations<T>(items: readonly T[], k: number, start = 0, picked: T[] = []): Generator<T[]> {
  if (picked.length === k) { yield [...picked]; return; }
  for (let i = start; i < items.length; i++) {
    picked.push(items[i]);
    yield* combinations(items, k, i + 1, picked);
    picked.pop();
  }
}

const read = (ganZhi: GanZhi, layer: Read) => (layer === 'gan' ? ganZhi[0] : layer === 'zhi' ? ganZhi[1] : ganZhi);

/**
 * 所给干支之间、rules 能认出的全部干支关系：每条规则对每个两柱 / 三柱组合套一遍。
 * 同一组字在几个组合里出现，就输出几条（两个子都冲午，是两条六冲）。
 * slots 按 members 的顺序排列。
 */
export function matchRelations<R extends { kind: string }>(rules: readonly RuleFor<R>[], members: readonly Member[]): R[] {
  const relations: R[] = [];
  for (const rule of rules) {
    for (const combo of combinations(members, rule.arity)) {
      const slots = combo.map(m => m.slot);
      const chars = combo.map(m => read(m.ganZhi, rule.read));
      const payload = rule.match(chars, slots);
      if (payload === undefined) continue;
      relations.push({
        id: relationId(rule.kind, slots), kind: rule.kind, slots, reach: reachOf(slots),
        [CHARS_FIELD[rule.read]]: chars, ...payload,
      } as unknown as R);
    }
  }
  return relations;
}

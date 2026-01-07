/**
 * EffectChain manages an ordered list of effects and generates Strudel code
 */

import {
  EffectInstance,
  effectDefinitions,
  createEffectInstance,
  instanceToStrudel,
} from './EffectDefinitions';

export interface EffectChainState {
  effects: EffectInstance[];
}

/**
 * Create empty effect chain state
 */
export function createEmptyChain(): EffectChainState {
  return { effects: [] };
}

/**
 * Add an effect to the chain
 */
export function addEffect(
  chain: EffectChainState,
  effectId: string,
  position?: number
): EffectChainState {
  const instance = createEffectInstance(effectId);
  if (!instance) return chain;

  const newEffects = [...chain.effects];
  if (position !== undefined && position >= 0 && position <= newEffects.length) {
    newEffects.splice(position, 0, instance);
  } else {
    newEffects.push(instance);
  }

  return { effects: newEffects };
}

/**
 * Remove an effect from the chain by instance ID
 */
export function removeEffect(
  chain: EffectChainState,
  instanceId: string
): EffectChainState {
  return {
    effects: chain.effects.filter((e) => e.id !== instanceId),
  };
}

/**
 * Update effect parameter values
 */
export function updateEffectValues(
  chain: EffectChainState,
  instanceId: string,
  newValues: Record<string, number>
): EffectChainState {
  return {
    effects: chain.effects.map((e) =>
      e.id === instanceId
        ? { ...e, values: { ...e.values, ...newValues } }
        : e
    ),
  };
}

/**
 * Toggle effect bypass state
 */
export function toggleEffectBypass(
  chain: EffectChainState,
  instanceId: string
): EffectChainState {
  return {
    effects: chain.effects.map((e) =>
      e.id === instanceId ? { ...e, bypassed: !e.bypassed } : e
    ),
  };
}

/**
 * Reorder effects in the chain
 */
export function reorderEffects(
  chain: EffectChainState,
  fromIndex: number,
  toIndex: number
): EffectChainState {
  const newEffects = [...chain.effects];
  const [moved] = newEffects.splice(fromIndex, 1);
  newEffects.splice(toIndex, 0, moved);
  return { effects: newEffects };
}

/**
 * Move effect by ID to new position
 */
export function moveEffect(
  chain: EffectChainState,
  instanceId: string,
  toIndex: number
): EffectChainState {
  const fromIndex = chain.effects.findIndex((e) => e.id === instanceId);
  if (fromIndex === -1) return chain;
  return reorderEffects(chain, fromIndex, toIndex);
}

/**
 * Generate Strudel code for the entire effect chain
 */
export function chainToStrudel(chain: EffectChainState): string {
  return chain.effects
    .filter((e) => !e.bypassed)
    .map(instanceToStrudel)
    .join('');
}

/**
 * Get effect definition for an instance
 */
export function getEffectDefinition(instance: EffectInstance) {
  return effectDefinitions[instance.effectId];
}

/**
 * Serialize chain to JSON-safe object
 */
export function serializeChain(chain: EffectChainState): string {
  return JSON.stringify(chain);
}

/**
 * Deserialize chain from JSON string
 */
export function deserializeChain(json: string): EffectChainState {
  try {
    const parsed = JSON.parse(json);
    if (parsed && Array.isArray(parsed.effects)) {
      return parsed as EffectChainState;
    }
  } catch {
    // Invalid JSON, return empty chain
  }
  return createEmptyChain();
}

/**
 * Clone a chain (deep copy)
 */
export function cloneChain(chain: EffectChainState): EffectChainState {
  return {
    effects: chain.effects.map((e) => ({
      ...e,
      values: { ...e.values },
    })),
  };
}

/**
 * Check if two chains are equal
 */
export function chainsEqual(a: EffectChainState, b: EffectChainState): boolean {
  if (a.effects.length !== b.effects.length) return false;
  return a.effects.every((ea, i) => {
    const eb = b.effects[i];
    if (ea.id !== eb.id || ea.effectId !== eb.effectId || ea.bypassed !== eb.bypassed) {
      return false;
    }
    const keysA = Object.keys(ea.values);
    const keysB = Object.keys(eb.values);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) => ea.values[k] === eb.values[k]);
  });
}

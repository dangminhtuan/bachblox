import React from 'react';
import { GameComponentProps, GameManifest } from '../types/platform';
import { GAME_MANIFESTS } from './manifests';
import { SuperFifaGame } from './superFifa/SuperFifaGame';
import { Forest99Game } from './forest99/Forest99Game';
import { TypeRaceGame } from './typeRace/TypeRaceGame';

export interface RegisteredGame {
  manifest: GameManifest;
  Component: React.FC<GameComponentProps & { isPaused: boolean }>;
}

const COMPONENT_MAP: Record<string, React.FC<GameComponentProps & { isPaused: boolean }>> = {
  'super-fifa': SuperFifaGame,
  'forest-99': Forest99Game,
  'type-race': TypeRaceGame,
};

export const GAME_REGISTRY: RegisteredGame[] = GAME_MANIFESTS.map((manifest) => ({
  manifest,
  Component: COMPONENT_MAP[manifest.id],
}));

export function getRegisteredGame(gameId: string | null): RegisteredGame | undefined {
  if (!gameId) return undefined;
  return GAME_REGISTRY.find((g) => g.manifest.id === gameId);
}

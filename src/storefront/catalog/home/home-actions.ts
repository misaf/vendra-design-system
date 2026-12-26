import {createContext, useContext} from 'react';
import type {HomeActions} from './home-contract.ts';

export const HomeActionsContext = createContext<HomeActions | null>(null);

export function useHomeActions(): HomeActions {
  const actions = useContext(HomeActionsContext);
  if (!actions) throw new Error('Home actions require a provider boundary');
  return actions;
}

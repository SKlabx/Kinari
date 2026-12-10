import { createContext, useContext } from 'react';
import type { Repositories } from '../data/repositories';

export const RepositoriesContext = createContext<Repositories | null>(null);

/** 画面からデータ層を使うときの入口 */
export function useRepositories(): Repositories {
  const repositories = useContext(RepositoriesContext);
  if (!repositories) {
    throw new Error('RepositoriesProvider の内側で使ってください');
  }
  return repositories;
}

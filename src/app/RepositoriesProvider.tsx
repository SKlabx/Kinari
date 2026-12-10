import type { ReactNode } from 'react';
import type { Repositories } from '../data/repositories';
import { RepositoriesContext } from '../state/repositoriesContext';

interface RepositoriesProviderProps {
  repositories: Repositories;
  children: ReactNode;
}

export function RepositoriesProvider({ repositories, children }: RepositoriesProviderProps) {
  return <RepositoriesContext value={repositories}>{children}</RepositoriesContext>;
}

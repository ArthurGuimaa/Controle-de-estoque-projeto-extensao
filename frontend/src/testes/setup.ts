// Executado antes de cada arquivo de teste.
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// desmonta o que foi desenhado em um teste antes do próximo
afterEach(() => cleanup());

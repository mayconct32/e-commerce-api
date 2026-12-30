import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { BiomeExplorer } from '../components/world/BiomeExplorer';
import { CreatureRoster } from '../components/world/CreatureRoster';
import { PageMascot } from '../components/world/PageMascot';
import { WorldProvider } from '../world/WorldContext';
import {
  CREATURES,
  CREATURE_KINDS,
  CREATURE_ORDER,
  creaturesByKind,
} from '../world/creatures';
import { makeProduct } from './fixtures';

describe('criaturas do mundo', () => {
  it('cataloga 33 criaturas entre animais, monstros e chefes', () => {
    expect(CREATURE_ORDER).toHaveLength(33);
    expect(Object.keys(CREATURES)).toHaveLength(33);
    expect(CREATURE_KINDS).toEqual(['animal', 'monster', 'boss']);
    expect(creaturesByKind('animal')).toHaveLength(6);
    expect(creaturesByKind('monster')).toHaveLength(9);
    expect(creaturesByKind('boss')).toHaveLength(18);

    for (const id of CREATURE_ORDER) {
      const creature = CREATURES[id];
      expect(creature.id).toBe(id);
      expect(creature.name.trim()).not.toBe('');
      expect(creature.originalName.trim()).not.toBe('');
      expect(creature.role.trim()).not.toBe('');
      expect(CREATURE_KINDS).toContain(creature.kind);
    }
  });

  it('troca categorias e seleciona criaturas no bestiário', async () => {
    const user = userEvent.setup();
    render(<CreatureRoster />);

    const bossGroup = screen.getByRole('group', { name: /Criaturas: Chefes/i });
    expect(within(bossGroup).getAllByRole('button')).toHaveLength(18);
    expect(screen.getByRole('heading', { name: 'Olho de Cthulhu' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Animais' }));
    const animalGroup = screen.getByRole('group', { name: /Criaturas: Animais/i });
    expect(within(animalGroup).getAllByRole('button')).toHaveLength(6);
    expect(screen.getByRole('heading', { name: 'Coelho' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Monstros' }));
    const monsterGroup = screen.getByRole('group', { name: /Criaturas: Monstros/i });
    expect(within(monsterGroup).getAllByRole('button')).toHaveLength(9);
    expect(screen.getByRole('heading', { name: 'Slime Azul' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Chefes' }));
    await user.click(screen.getByRole('button', { name: 'Senhor da Lua' }));
    expect(screen.getByRole('heading', { name: 'Senhor da Lua' })).toBeInTheDocument();
    expect(screen.getByText('Moon Lord')).toBeInTheDocument();
  });

  it('usa criaturas oficiais como mascotes de página', () => {
    const { container } = render(<PageMascot creature="moonLord" />);

    expect(container.querySelector('[data-creature="moonLord"]')).toBeInTheDocument();
    expect(container.querySelector('.creature-sprite img')).toHaveAttribute(
      'src',
      '/terraria/creatures/moon-lord.png',
    );
    expect(screen.getByText('Senhor da Lua')).toBeInTheDocument();
  });

  it('mostra a criatura do bioma no explorador e a troca junto com o cenário', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <WorldProvider initialHour={9.5} initialAuto={false}>
          <BiomeExplorer products={[makeProduct({ id: 7, name: 'Bloco de Terra', price: 12 })]} />
        </WorldProvider>
      </MemoryRouter>,
    );

    expect(document.querySelector('.biome-stage__creature [data-creature="bunny"]')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Corrupção/i }));
    expect(
      document.querySelector('.biome-stage__creature [data-creature="eaterOfSouls"]'),
    ).toBeInTheDocument();
  });
});

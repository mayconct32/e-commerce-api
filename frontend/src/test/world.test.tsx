import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { REFERENCE_ITEMS } from '../components/art/ReferenceItemSprite';
import { BiomeExplorer } from '../components/world/BiomeExplorer';
import { BiomeScene } from '../components/world/BiomeScene';
import { HeroWorld } from '../components/world/HeroWorld';
import { ReferenceInventory } from '../components/world/ReferenceInventory';
import { WorldCycleControls } from '../components/world/WorldCycleControls';
import { WorldFrame } from '../components/world/WorldFrame';
import { WorldProvider } from '../world/WorldContext';
import {
  BIOMES,
  BIOME_ORDER,
  NPCS,
  formatWorldHour,
  getSkyState,
  groupProductsByBiome,
  normalizeHour,
} from '../world/world';
import { makeProduct } from './fixtures';

describe('modelo do mundo', () => {
  it('normaliza o relógio e formata horas com arredondamento seguro', () => {
    expect(normalizeHour(25)).toBe(1);
    expect(normalizeHour(-1)).toBe(23);
    expect(normalizeHour(Number.NaN)).toBe(0);
    expect(formatWorldHour(9.5)).toBe('09:30');
    expect(formatWorldHour(23.999)).toBe('00:00');
    expect(formatWorldHour(-0.5)).toBe('23:30');
  });

  it('calcula fases, luz e astros ao longo do dia', () => {
    expect(getSkyState(6.3).phase).toBe('dawn');
    expect(getSkyState(9.5).phase).toBe('morning');
    expect(getSkyState(14).phase).toBe('afternoon');
    expect(getSkyState(18.2).phase).toBe('dusk');
    expect(getSkyState(23).phase).toBe('night');

    const noon = getSkyState(12);
    const midnight = getSkyState(0);
    expect(noon.daylight).toBeGreaterThan(midnight.daylight);
    expect(midnight.starsOpacity).toBeGreaterThan(noon.starsOpacity);
    expect(noon.sun.opacity).toBeGreaterThan(0);
    expect(midnight.moon.opacity).toBeGreaterThan(0);
    expect(noon.sun.elevation).toBeGreaterThan(midnight.sun.elevation);
    expect(noon.sun.x).toBeGreaterThanOrEqual(0);
    expect(noon.sun.x).toBeLessThanOrEqual(1);
    expect(noon.cssVars).toMatchObject({
      '--sky-top': noon.top,
      '--sky-mid': noon.middle,
      '--sky-horizon': noon.horizon,
    });
  });

  it('mantém nove biomas com residentes válidos e doze NPCs catalogados', () => {
    expect(BIOME_ORDER).toHaveLength(9);
    expect(new Set(BIOME_ORDER).size).toBe(9);
    expect(Object.keys(NPCS)).toHaveLength(12);

    for (const id of BIOME_ORDER) {
      const biome = BIOMES[id];
      expect(biome.name.length).toBeGreaterThan(0);
      expect(biome.residents.length).toBeGreaterThan(0);
      for (const resident of biome.residents) {
        expect(NPCS[resident.npc]).toBeDefined();
        expect(resident.line.length).toBeGreaterThan(20);
      }
    }
  });

  it('agrupa produtos por bioma de forma estável, sem alterar a lista original', () => {
    const products = [
      makeProduct({ id: 3, name: 'Terceiro' }),
      makeProduct({ id: 1, name: 'Primeiro' }),
      makeProduct({ id: 2, name: 'Segundo' }),
      makeProduct({ id: 10, name: 'Décimo' }),
    ];
    const snapshot = products.map((product) => product.id);
    const grouped = groupProductsByBiome(products);

    expect(products.map((product) => product.id)).toEqual(snapshot);
    expect(grouped.forest.map((product) => product.id)).toEqual([1]);
    expect(grouped.corruption.map((product) => product.id)).toEqual([2]);
    expect(grouped.crimson.map((product) => product.id)).toEqual([3]);
    expect(grouped.hallow.map((product) => product.id)).toEqual([10]);
    expect(grouped.desert).toEqual([]);
    expect(groupProductsByBiome(products)).toEqual(grouped);
  });

  it('lista as 21 relíquias de referência com raridade e nomes originais', () => {
    expect(REFERENCE_ITEMS).toHaveLength(21);
    expect(new Set(REFERENCE_ITEMS.map((item) => item.id)).size).toBe(21);
    const originals = REFERENCE_ITEMS.map((item) => item.originalName);
    expect(originals).toEqual(
      expect.arrayContaining([
        'Copper Shortsword',
        "Night's Edge",
        'Terra Blade',
        'Zenith',
        'Minishark',
        'Starfury',
        'Muramasa',
        'Magic Mirror',
        'Hermes Boots',
        'Cloud in a Bottle',
        'Anklet of the Wind',
        'Band of Regeneration',
        'Healing Potion',
        'Mana Potion',
        'Life Crystal',
        'Fallen Star',
        'Gold Coin',
        'Platinum Coin',
        'Demonite Ore',
        'Hellstone Bar',
        'Suspicious Looking Eye',
      ]),
    );
    for (const item of REFERENCE_ITEMS) {
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.description.length).toBeGreaterThan(20);
      expect(item.rarity).toMatch(/^(common|uncommon|rare|epic|legendary)$/);
    }
  });
});

describe('ciclo do mundo e controles acessíveis', () => {
  it('renderiza o contêiner mundial com variáveis de céu e fase', () => {
    render(
      <WorldProvider initialHour={22} initialAuto={false}>
        <WorldFrame>
          <p>Conteúdo</p>
        </WorldFrame>
      </WorldProvider>,
    );
    const shell = screen.getByText('Conteúdo').closest('.app-shell');
    expect(shell).toHaveAttribute('data-world-phase', 'night');
    expect(shell?.getAttribute('style')).toContain('--sky-top');
    expect(shell?.getAttribute('style')).toContain('--world-canvas');
  });

  it('muda horário por presets, slider e retoma o modo automático', async () => {
    render(
      <WorldProvider initialHour={9.5} initialAuto={false}>
        <WorldCycleControls />
      </WorldProvider>,
    );

    expect(screen.getByText('Manhã')).toBeInTheDocument();
    expect(screen.getByText('09:30')).toBeInTheDocument();
    expect(screen.getByText('Manual')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Noite' }));
    expect(screen.getByText('Noite', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText('22:00')).toBeInTheDocument();

    const slider = screen.getByRole('slider', { name: 'Horário do mundo' });
    fireEvent.change(slider, { target: { value: '18.2' } });
    expect(screen.getByText('Pôr do sol', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText('18:12')).toBeInTheDocument();
    expect(slider).toHaveAttribute('aria-valuetext', '18:12, Pôr do sol');

    await userEvent.click(screen.getByRole('button', { name: 'Voltar ao automático' }));
    expect(screen.getByText('Automático')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pausar ciclo/i })).toBeInTheDocument();
  });

  it('permite controlar o sol e a lua pelo teclado no herói', async () => {
    render(
      <WorldProvider initialHour={12} initialAuto={false}>
        <HeroWorld />
      </WorldProvider>,
    );
    const sun = screen.getByRole('slider', { name: /Sol:/i });
    expect(sun).toHaveAttribute('aria-valuenow', '12');

    sun.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('slider', { name: /Sol:/i })).toHaveAttribute('aria-valuenow', '12.5');
    expect(screen.getByRole('slider', { name: /Sol:/i })).toHaveAttribute(
      'aria-valuetext',
      '12:30, Tarde',
    );

    await userEvent.keyboard('{End}');
    expect(screen.getByRole('slider', { name: /Lua:/i })).toHaveAttribute('aria-valuenow', '18');
  });

  it('mostra a lua à noite e ajusta o horário lunar com o teclado', async () => {
    render(
      <WorldProvider initialHour={22} initialAuto={false}>
        <HeroWorld />
      </WorldProvider>,
    );
    const moon = screen.getByRole('slider', { name: /Lua:/i });
    expect(moon).toHaveAttribute('aria-valuenow', '22');
    moon.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(moon).toHaveAttribute('aria-valuenow', '21.5');
    expect(screen.getByText(/Noite na floresta/i)).toBeInTheDocument();
  });
});

describe('explorador de biomas', () => {
  const products = [
    makeProduct({ id: 1, name: 'Espada de Cobre', price: 19.9 }),
    makeProduct({ id: 2, name: 'Picareta de Ferro', price: 45 }),
    makeProduct({ id: 3, name: 'Poção de Musgo', price: 12.9 }),
    makeProduct({ id: 4, name: 'Arco de Caçador', price: 89 }),
  ];

  it('troca de bioma, cenário e residente mantendo produtos reais da API', async () => {
    render(
      <MemoryRouter>
        <WorldProvider initialHour={9.5} initialAuto={false}>
          <BiomeExplorer products={products} />
        </WorldProvider>
      </MemoryRouter>,
    );

    const tabList = document.querySelector('.biome-explorer__tabs')!;
    expect(tabList.querySelectorAll('.biome-tab')).toHaveLength(9);
    expect(screen.getByRole('button', { name: /Floresta/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(/A API não possui categorias/i)).toBeInTheDocument();
    expect(screen.getByText('Espada de Cobre')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Deserto/i }));
    expect(screen.getByRole('heading', { name: /Deserto/i })).toBeInTheDocument();
    expect(screen.getByText(/Areia por todo lado/i)).toBeInTheDocument();
    expect(document.querySelector('.biome-scene')).toHaveAttribute('data-biome', 'desert');

    await userEvent.click(screen.getByRole('button', { name: /Floresta/i }));
    const residents = screen.getByRole('group', { name: /Moradores de Floresta/i });
    const guideButton = within(residents).getByRole('button', { name: /^Guia/ });
    await userEvent.click(guideButton);
    expect(screen.getByText(/Siga pelas trilhas/i)).toBeInTheDocument();
    expect(guideButton).toHaveAttribute('aria-pressed', 'true');

    const productLink = screen.getByRole('link', { name: /Espada de Cobre/i });
    expect(productLink).toHaveAttribute('href', '/produto/1');
    expect(screen.getByText(/preços e disponibilidade vêm sempre do catálogo real/i)).toBeInTheDocument();
  });

  it('exibe estado vazio quando o catálogo ainda não tem itens para o bioma', async () => {
    render(
      <MemoryRouter>
        <WorldProvider initialHour={9.5} initialAuto={false}>
          <BiomeExplorer products={[]} />
        </WorldProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText(/O catálogo ainda não trouxe itens ativos/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Cavernas/i }));
    expect(screen.getByText(/O catálogo ainda não trouxe itens ativos/i)).toBeInTheDocument();
  });
});

describe('baú de referências decorativas', () => {
  it('abre e fecha, seleciona relíquias e deixa claro que não estão à venda', async () => {
    render(<ReferenceInventory />);

    expect(screen.getByText(/Não está à venda/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /relíquia decorativa/i })).toHaveLength(21);
    expect(screen.getByRole('heading', { name: 'Gume da Noite' })).toBeInTheDocument();

    const toggle = screen.getByRole('button', { name: /Fechar o baú de referências/i });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /Examinar Zênite/i })).not.toBeInTheDocument();

    await userEvent.click(toggle);
    await userEvent.click(screen.getByRole('button', { name: /Examinar Zênite/i }));
    expect(screen.getByRole('heading', { name: 'Zênite' })).toBeInTheDocument();
    expect(screen.getByText('Zenith', { selector: '.reference-inspector__original' })).toBeInTheDocument();
    expect(screen.getByText('Lendário')).toBeInTheDocument();
    expect(screen.getByText(/Raridade e descrição são apenas ilustrativas/i)).toBeInTheDocument();
  });
});

describe('cena de bioma', () => {
  it('desenha o céu fora das cavernas e oculta astros quando solicitado', () => {
    const sky = getSkyState(12);
    const { rerender, container } = render(
      <BiomeScene biome="forest" sky={sky} hideAstro />,
    );
    expect(container.querySelector('.biome-scene')).toHaveAttribute('data-biome', 'forest');
    expect(container.querySelector('.world-sky')).toBeInTheDocument();
    expect(container.querySelector('.world-astro')).toBeNull();

    rerender(<BiomeScene biome="caverns" sky={sky} />);
    expect(container.querySelector('.biome-scene')).toHaveAttribute('data-biome', 'caverns');
    expect(container.querySelector('.world-sky')).toBeNull();

    rerender(<BiomeScene biome="forest" sky={sky} />);
    expect(container.querySelector('.world-astro--sun')).toBeInTheDocument();
  });
});

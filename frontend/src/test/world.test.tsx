import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { REFERENCE_ITEMS } from '../components/art/ReferenceItemSprite';
import { BiomeExplorer } from '../components/world/BiomeExplorer';
import { BiomeScene } from '../components/world/BiomeScene';
import { HeroWorld } from '../components/world/HeroWorld';
import { AmbientSky } from '../components/world/AmbientSky';
import { ReferenceInventory } from '../components/world/ReferenceInventory';
import { WorldFrame } from '../components/world/WorldFrame';
import { WorldProvider, useWorld } from '../world/WorldContext';
import {
  BIOMES,
  BIOME_ORDER,
  NPCS,
  countProductsWithoutBiome,
  formatWorldHour,
  getProductBiomes,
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

  it('mantém nove biomas com residentes válidos e dezoito NPCs catalogados', () => {
    expect(BIOME_ORDER).toHaveLength(9);
    expect(new Set(BIOME_ORDER).size).toBe(9);
    expect(Object.keys(NPCS)).toHaveLength(18);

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

  it('agrupa produtos por bioma conforme a origem real, sem inventar associações', () => {
    const products = [
      makeProduct({ id: 3, name: 'Lâmina da Terra' }),
      makeProduct({ id: 1, name: 'Espada Curta de Cobre' }),
      makeProduct({ id: 2, name: 'Minério de Demonita' }),
      makeProduct({ id: 10, name: 'Olho Suspeito' }),
      makeProduct({ id: 11, name: 'Espelho Mágico' }),
      makeProduct({ id: 12, name: 'Poção de Cura' }),
      makeProduct({ id: 13, name: 'Produto Sem Origem' }),
    ];
    const snapshot = products.map((product) => product.id);
    const grouped = groupProductsByBiome(products);

    expect(products.map((product) => product.id)).toEqual(snapshot);
    expect(grouped.forest.map((product) => product.id)).toEqual([1]);
    expect(grouped.corruption.map((product) => product.id)).toEqual([2, 10]);
    expect(grouped.crimson.map((product) => product.id)).toEqual([10]);
    expect(grouped.hallow.map((product) => product.id)).toEqual([3]);
    expect(grouped.caverns.map((product) => product.id)).toEqual([11]);
    expect(grouped.snow.map((product) => product.id)).toEqual([11]);
    expect(grouped.desert).toEqual([]);
    expect(grouped.ocean).toEqual([]);
    expect(getProductBiomes({ name: 'Poção de Cura' })).toEqual([]);
    expect(getProductBiomes({ name: 'Produto Sem Origem' })).toEqual([]);
    expect(countProductsWithoutBiome(products)).toBe(2);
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

function WorldProbe() {
  const { auto, sky } = useWorld();
  return (
    <output data-testid="world-probe" data-auto={String(auto)}>
      {sky.phaseLabel} · {sky.timeLabel}
    </output>
  );
}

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

  it('avança o dia e a noite automaticamente, sem painel de controle', () => {
    vi.useFakeTimers();
    let now = 0;
    const nowSpy = vi.spyOn(performance, 'now').mockImplementation(() => now);
    const { container } = render(
      <WorldProvider initialHour={9.5}>
        <WorldProbe />
      </WorldProvider>,
    );

    expect(screen.getByTestId('world-probe')).toHaveAttribute('data-auto', 'true');
    expect(screen.getByTestId('world-probe')).toHaveTextContent('09:30');
    expect(container.querySelector('.world-clock')).toBeNull();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();

    now = 5000;
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId('world-probe')).toHaveTextContent('10:00');

    nowSpy.mockRestore();
    vi.useRealTimers();
  });

  it('exibe no herói a cena autêntica de Terraria, sem sol ou lua', () => {
    const { container } = render(
      <WorldProvider initialHour={12} initialAuto={false}>
        <HeroWorld />
      </WorldProvider>,
    );

    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(container.querySelector('.world-sky, .world-astro, .hero__astro')).toBeNull();
    const scene = container.querySelector('.biome-scene');
    const art = container.querySelector('.biome-scene__art');
    expect(art).toHaveAttribute('src', '/terraria/biomes/forest.webp');
    expect(art).toHaveAttribute('loading', 'eager');
    expect(art).toHaveAttribute('fetchpriority', 'high');
    expect(scene).toHaveAttribute('data-biome', 'forest');
    expect(scene).toHaveAttribute('data-phase', 'afternoon');
    expect(container.querySelector('.hero__merchant')).toHaveAttribute(
      'src',
      '/terraria/npc/merchant.png',
    );
    expect(container.querySelector('.hero__chest')).toHaveAttribute(
      'src',
      '/terraria/ui/chest-gold.png',
    );
    expect(container.querySelector('.hero__logo')).toHaveAttribute(
      'src',
      '/terraria/ui/terraria-logo.png',
    );
    expect(container.querySelector('.hero__merchant-bubble')).toBeNull();
    expect(container.querySelectorAll('.hero__leaves span')).toHaveLength(5);
  });

  it('conversa com os personagens do herói e reage ao clique', async () => {
    const { container } = render(
      <WorldProvider initialHour={12} initialAuto={false}>
        <HeroWorld />
      </WorldProvider>,
    );

    const merchantButton = screen.getByRole('button', { name: 'Conversar com o mercador' });
    await userEvent.click(merchantButton);

    const speech = container.querySelector('.hero__speech');
    expect(speech).toHaveTextContent('Mercador');
    await waitFor(() => expect(merchantButton).toHaveClass('is-poked'));

    await userEvent.keyboard('{Escape}');
    expect(container.querySelector('.hero__speech')).toBeNull();

    const chestButton = screen.getByRole('button', { name: 'Espiar o baú dourado' });
    await userEvent.click(chestButton);
    expect(container.querySelector('.hero__speech')).toHaveTextContent('Baú dourado');
    expect(container.querySelectorAll('.hero__chest-coins span')).toHaveLength(5);

    const bunnyButton = screen.getByRole('button', { name: 'Acariciar o coelho' });
    await userEvent.click(bunnyButton);
    expect(container.querySelector('.hero__speech')).toHaveTextContent('Coelho');
  });

  it('mantém a cena noturna do herói sem desenhar astros', () => {
    const { container } = render(
      <WorldProvider initialHour={22} initialAuto={false}>
        <HeroWorld />
      </WorldProvider>,
    );

    expect(container.querySelector('.world-astro--moon, .hero__astro')).toBeNull();
    expect(container.querySelector('.biome-scene')).toHaveAttribute('data-phase', 'night');
  });
});

describe('explorador de biomas', () => {
  const products = [
    makeProduct({ id: 1, name: 'Espada Curta de Cobre', price: 19.9 }),
    makeProduct({ id: 2, name: 'Minério de Demonita', price: 34.9 }),
    makeProduct({ id: 3, name: 'Espelho Mágico', price: 59.9 }),
    makeProduct({ id: 4, name: 'Poção de Cura', price: 14.9 }),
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
    expect(screen.queryByText(/A API não possui categorias/i)).not.toBeInTheDocument();
    expect(screen.getByText('Espada Curta de Cobre')).toBeInTheDocument();
    expect(screen.queryByText('Poção de Cura')).not.toBeInTheDocument();
    expect(
      screen.getByText(/Curadoria pela origem no Terraria.*1 item sem bioma fixo fica/i),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Corrupção/i }));
    expect(screen.getByText('Minério de Demonita')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Neve/i }));
    expect(screen.getByText('Espelho Mágico')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Deserto/i }));
    expect(screen.getByRole('heading', { name: /Deserto/i })).toBeInTheDocument();
    expect(screen.queryByText(/Areia por todo lado/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Nenhum item deste bioma por enquanto/i)).toBeInTheDocument();
    expect(document.querySelector('.biome-scene')).toHaveAttribute('data-biome', 'desert');

    await userEvent.click(screen.getByRole('button', { name: /Floresta/i }));
    const residents = screen.getByRole('group', { name: /Moradores de Floresta/i });
    const guideButton = within(residents).getByRole('button', { name: 'Guia' });
    await userEvent.click(guideButton);
    expect(screen.queryByText(/Siga pelas trilhas/i)).not.toBeInTheDocument();
    expect(guideButton).toHaveAttribute('aria-pressed', 'true');

    const productLink = screen.getByRole('link', { name: /Espada Curta de Cobre/i });
    expect(productLink).toHaveAttribute('href', '/produto/1');
    expect(screen.queryByText(/preços e disponibilidade vêm sempre/i)).not.toBeInTheDocument();
  });

  it('exibe estado vazio quando o catálogo ainda não tem itens para o bioma', async () => {
    render(
      <MemoryRouter>
        <WorldProvider initialHour={9.5} initialAuto={false}>
          <BiomeExplorer products={[]} />
        </WorldProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText(/Nenhum item deste bioma por enquanto/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Cavernas/i }));
    expect(screen.getByText(/Nenhum item deste bioma por enquanto/i)).toBeInTheDocument();
  });
});

describe('baú de relíquias do catálogo', () => {
  it('abre, fecha e seleciona itens reais do catálogo sem textos redundantes', async () => {
    const zenith = makeProduct({ id: 5, name: 'Zênite', price: 1199.9 });
    render(
      <MemoryRouter>
        <ReferenceInventory products={[zenith]} />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/Não está à venda/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Examinar/i })).toHaveLength(21);
    expect(screen.getByRole('heading', { name: 'Gume da Noite' })).toBeInTheDocument();

    const toggle = screen.getByRole('button', { name: /Fechar o baú de relíquias/i });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /Examinar Zênite/i })).not.toBeInTheDocument();

    await userEvent.click(toggle);
    await userEvent.click(screen.getByRole('button', { name: /Examinar Zênite/i }));
    expect(screen.getByRole('heading', { name: 'Zênite' })).toBeInTheDocument();
    expect(screen.getByText('Zenith', { selector: '.reference-inspector__original' })).toBeInTheDocument();
    expect(screen.getByText('Lendário')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver item/i })).toHaveAttribute('href', '/produto/5');
    expect(screen.queryByText(/Raridade e descrição são apenas ilustrativas/i)).not.toBeInTheDocument();
  });
});

describe('camada ambiente do céu', () => {
  it('usa sprite sheet animado do Olho de Cthulhu com aura e rastro sem bloquear leitores de tela', () => {
    const { container } = render(<AmbientSky />);
    const layer = container.querySelector('.ambient-sky');
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    const sprite = container.querySelector('img.ambient-sky__sprite');
    expect(sprite).toBeInTheDocument();
    expect(sprite).toHaveAttribute('src', '/terraria/creatures/eye-of-cthulhu-flight.png');
    expect(sprite).toHaveAttribute('alt', '');
    expect(container.querySelector('.ambient-sky__sprite-window')).toBeInTheDocument();
    expect(container.querySelector('.ambient-sky__aura')).toBeInTheDocument();
    expect(container.querySelectorAll('.ambient-sky__servant')).toHaveLength(2);
    expect(container.querySelectorAll('.ambient-sky__spark')).toHaveLength(14);
    expect(container.querySelector('.ambient-sky__omen')).toHaveTextContent(
      'Você sente uma presença maligna observando você...',
    );
    expect(container.querySelector('.ambient-sky__falling-star')).toBeInTheDocument();
    expect(container.querySelector('.ambient-sky__bossbar')).toBeNull();
  });
});

describe('cena de bioma', () => {
  it('usa fundos oficiais de Terraria e monta as cavernas sem astros', () => {
    const sky = getSkyState(12);
    const { rerender, container } = render(<BiomeScene biome="forest" sky={sky} />);
    const forest = container.querySelector('.biome-scene');
    expect(forest).toHaveAttribute('data-biome', 'forest');
    expect(forest).toHaveAttribute('data-phase', 'afternoon');
    expect(container.querySelector('.world-sky, .world-astro, .hero__astro')).toBeNull();
    expect(container.querySelector('.biome-scene__art')).toBeInTheDocument();
    expect(container.querySelector('.biome-scene__prop')).toBeNull();

    rerender(<BiomeScene biome="caverns" sky={sky} />);
    expect(container.querySelector('.biome-scene')).toHaveAttribute('data-biome', 'caverns');
    expect(container.querySelector('.world-astro--sun')).toBeNull();
    expect(container.querySelector('.biome-scene__cavern-floor')).toBeInTheDocument();
    expect(container.querySelector('.biome-scene__prop--chest')).toHaveAttribute(
      'src',
      '/terraria/ui/chest-gold.png',
    );
  });
});

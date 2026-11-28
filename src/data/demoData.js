export const DEMO_CATEGORIES = [
  { id: 'cat-1', name: 'Labiales', slug: 'labiales', sort_order: 1 },
  { id: 'cat-2', name: 'Rostro', slug: 'rostro', sort_order: 2 },
  { id: 'cat-3', name: 'Ojos', slug: 'ojos', sort_order: 3 },
  { id: 'cat-4', name: 'Skincare', slug: 'skincare', sort_order: 4 },
  { id: 'cat-5', name: 'Accesorios', slug: 'accesorios', sort_order: 5 },
];

export const DEMO_PRODUCTS = [
  {
    id: 'demo-1',
    name: 'Labial Velvet Rose Matte',
    description:
      'Acabado aterciopelado de larga duración enriquecido con vitamina E. No reseca los labios y mantiene un tono rosa empolvado elegante todo el día.',
    category_id: 'cat-1',
    categories: { id: 'cat-1', name: 'Labiales', slug: 'labiales' },
    image_url:
      'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=800&q=80',
    image_path: null,
    retail_price: 55,
    wholesale_price: 42,
    stock: 12,
    sold_count: 18,
    status: 'Disponible',
  },
  {
    id: 'demo-2',
    name: 'Sérum Iluminador Niacinamida 10%',
    description:
      'Fórmula ligera hidratante que unifica el tono, minimiza poros y aporta un glow saludable antes del maquillaje.',
    category_id: 'cat-4',
    categories: { id: 'cat-4', name: 'Skincare', slug: 'skincare' },
    image_url:
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
    image_path: null,
    retail_price: 95,
    wholesale_price: 78,
    stock: 6,
    sold_count: 9,
    status: 'Disponible',
  },
  {
    id: 'demo-3',
    name: 'Rubor Líquido Silk Blush',
    description:
      'Rubor líquido de alta pigmentación y fácil difuminado. Una gota basta para un acabado natural y luminoso en mejillas.',
    category_id: 'cat-2',
    categories: { id: 'cat-2', name: 'Rostro', slug: 'rostro' },
    image_url:
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80',
    image_path: null,
    retail_price: 68,
    wholesale_price: null,
    stock: 2,
    sold_count: 14,
    status: 'Reservado',
  },
  {
    id: 'demo-4',
    name: 'Paleta de Sombras Nude Atelier',
    description:
      '12 tonos neutros entre mates cremosos y shimmers champán ideales para looks de día y noche.',
    category_id: 'cat-3',
    categories: { id: 'cat-3', name: 'Ojos', slug: 'ojos' },
    image_url:
      'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=800&q=80',
    image_path: null,
    retail_price: 120,
    wholesale_price: 95,
    stock: 0,
    sold_count: 25,
    status: 'Vendido',
  },
];

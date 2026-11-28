import { Sparkles } from 'lucide-react';

const DEFAULT_CATEGORY_IMAGES = {
  todos:
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=300&q=80',
  labiales:
    'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=300&q=80',
  rostro:
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=300&q=80',
  ojos:
    'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=300&q=80',
  skincare:
    'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=300&q=80',
  accesorios:
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=300&q=80',
  perfumes:
    'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=300&q=80',
  maquillaje:
    'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=300&q=80',
  cuidado:
    'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=300&q=80',
  facial:
    'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=300&q=80',
};

function resolveCategoryImage(category, products) {
  const productWithImage = products.find(
    (p) => p.category_id === category.id && p.image_url
  );
  if (productWithImage?.image_url) return productWithImage.image_url;

  const key = (category.slug || category.name || '').toLowerCase();
  for (const [slugKey, url] of Object.entries(DEFAULT_CATEGORY_IMAGES)) {
    if (key.includes(slugKey)) return url;
  }
  return DEFAULT_CATEGORY_IMAGES.todos;
}

export default function CategoryCarousel({
  categories,
  products = [],
  selectedCategoryId,
  onSelectCategory,
}) {
  const allThumb =
    products.find((p) => p.image_url)?.image_url || DEFAULT_CATEGORY_IMAGES.todos;

  return (
    <nav aria-label="Categorías de productos" className="mx-auto max-w-6xl px-3 pt-2.5 pb-2">
      <div className="no-scrollbar flex items-start justify-start gap-3.5 overflow-x-auto px-1 py-1 sm:justify-center sm:gap-5">
        {/* Categoría Todos */}
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className="group flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center active:scale-95 transition"
        >
          <div
            className={`relative h-16 w-16 overflow-hidden rounded-full bg-white p-[2px] shadow-sm transition ${
              selectedCategoryId === 'all'
                ? 'ring-2 ring-[#ad6d7e] ring-offset-2 ring-offset-[#f8e9eb]'
                : 'ring-[1.5px] ring-[#d5aeb6] group-hover:ring-[#ad6d7e]'
            }`}
          >
            {allThumb ? (
              <img
                src={allThumb}
                alt="Todos los productos"
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-cream text-rose-gold">
                <Sparkles className="h-5 w-5" />
              </div>
            )}
          </div>
          <span
            className={`w-full truncate text-xs leading-tight ${
              selectedCategoryId === 'all'
                ? 'font-bold text-[#563540]'
                : 'font-medium text-[#51454a]'
            }`}
          >
            Todos
          </span>
        </button>

        {/* Categorías dinámicas */}
        {categories.map((cat) => {
          const isActive = selectedCategoryId === cat.id;
          const thumbUrl = resolveCategoryImage(cat, products);

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className="group flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center active:scale-95 transition"
            >
              <div
                className={`relative h-16 w-16 overflow-hidden rounded-full bg-white p-[2px] shadow-sm transition ${
                  isActive
                    ? 'ring-2 ring-[#ad6d7e] ring-offset-2 ring-offset-[#f8e9eb]'
                    : 'ring-[1.5px] ring-[#d5aeb6] group-hover:ring-[#ad6d7e]'
                }`}
              >
                <img
                  src={thumbUrl}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              <span
                className={`w-full truncate text-xs leading-tight ${
                  isActive ? 'font-bold text-[#563540]' : 'font-medium text-[#51454a]'
                }`}
              >
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

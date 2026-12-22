import { ProductId, ProductInfo, ProductInfoMap } from '@/type/dlsite/product'

async function fetchProductInfo(productId: ProductId) {
	const info = await fetchProductInfos([productId])
	return info[productId]
}

async function fetchProductInfos(productIds: ProductId[]): Promise<ProductInfoMap> {
	const baseUrl = 'https://www.dlsite.com/maniax/product/info/ajax'
	const productSearchParam = 'product_id'

	const separator = ','
	const requestIds = productIds.join(separator)

	const searchParams = new URLSearchParams({
		[productSearchParam]: requestIds
	})
	const url = new URL(`${baseUrl}?${searchParams}`)
	const infosRes = await fetch(url)

	if (!infosRes.ok) {
		throw new Error(`Failed to fetch product info: ${url}`)
	}

	const products: ProductInfoMap = await infosRes.json()
	return products
}

// MARK: - DProduct

class DProduct {
	private id: ProductId
	private info?: ProductInfo

	constructor(productId: ProductId, info?: ProductInfo) {
		this.id = productId
		this.info = info
	}

	static fromDom(dom: HTMLElement): DProduct | null {
		const id = DProduct.parseIdFromDom(dom)
		if (id == null) { return null }
		return new DProduct(id)
	}

	// findDom(): HTMLElement | undefined {
	// 	return this.findAllDom().at(0)
	// }

	// findAllDom(): HTMLElement[] {
	// 	// TODO
	// }

	// MARK: static methods

	static parseIdFromDom(dom: HTMLElement): ProductId | null {
		const productLink = dom.querySelector('.work_name > a')
		const rawUrl = productLink?.getAttribute('href')
		if (rawUrl == null) { return null }

		const url = new URL(rawUrl)
		// 末尾に`<ProductId>.html`の形でIDが含まれている
		const productId = url.pathname.split('/').at(-1)?.split('.').at(0)
		return productId as ProductId || null
	}
}

// MARK: - DProductManager

class DProductManager {
	private products: Map<ProductId, DProduct> = new Map()
	private pendingFetches: ProductId[] = []

	static instance: DProductManager = new DProductManager()
	static getInstance(): DProductManager { return DProductManager.instance }

	find(id: ProductId): DProduct | undefined {
		return this.products.get(id)
	}

	findOrRegister(id: ProductId): DProduct {
		if (!this.products.has(id)) {
			this.register(id)
		}

		return this.products.get(id)!
	}

	register(id: ProductId): DProduct {
		const product = new DProduct(id)
		this.products.set(id, product)
		this.pendingFetches.push(id)
		return product
	}

	// MARK: static methods

	static iterateProductDoms(container: ParentNode) {
		const listProducts = container.querySelectorAll<HTMLElement>('div#wishlist_work > div.one_column_work_list > article.one_column_work_item')
		const gridProducts = container.querySelectorAll<HTMLElement>('div#wishlist_work > ul.n_worklist > li')

		const products = Iterator.concat(listProducts, gridProducts)
		return products
	}

	static iterateProductIds(container: ParentNode): Iterator<ProductId> {
		const productDoms = DProductManager.iterateProductDoms(container)
		const products = productDoms
			.map(dom => DProduct.parseIdFromDom(dom))
			.filter((id): id is ProductId => id != null)
		return products
	}
}

<script setup lang="ts">
import { categories } from "~/data/explorer-demo"

definePageMeta({ layout: false })
useExplorerSeo({ title: "Chain Explorer Demo", description: "Explore sample blockchain data.", noindex: true })

const route = useRoute()
const search = ref("")
const saved = ref<string[]>([])
const mounted = ref(false)
const allRecords = categories.flatMap(category => category.records)
const sections = [...categories.map(({ key, label }) => ({ key, label })), { key: "bookmarks", label: "Bookmarks" }]
const section = computed(() => sections.find(item => item.key === route.query.view) || sections[0]!)
const records = computed(() => {
	const query = search.value.trim().toLowerCase()
	if (query) return allRecords.filter(record => [record.id, record.title].some(value => value.toLowerCase().includes(query)))
	if (section.value.key === "bookmarks") return allRecords.filter(record => saved.value.includes(record.id))
	return categories.find(category => category.key === section.value.key)?.records || []
})
const selected = computed(() => allRecords.find(record => record.id === route.query.record))

onMounted(() => {
	try {
		const data: unknown = JSON.parse(localStorage.getItem("chain-explorer-demo-bookmarks") || "[]")
		if (Array.isArray(data)) saved.value = data.filter(id => typeof id === "string")
	} catch { /* 浏览器限制本地存储时仍可浏览样例。 */ }
	mounted.value = true
})

function toggleBookmark(id: string) {
	saved.value = saved.value.includes(id) ? saved.value.filter(item => item !== id) : [...saved.value, id]
	try {
		localStorage.setItem("chain-explorer-demo-bookmarks", JSON.stringify(saved.value))
	} catch { /* 本次页面内保留收藏。 */ }
}
</script>

<template>
	<main class="demo">
		<header>
			<p class="label">Demo mode · Sample data</p>
			<h1>Chain Explorer</h1>
			<p>Browse sample blocks, transactions, addresses, validators, namespaces and gas fees.</p>
		<NuxtLink to="/demo/trading" no-prefetch>TradingView chart lab →</NuxtLink>
		</header>
		<nav aria-label="Explorer sections">
			<NuxtLink v-for="item in sections" :key="item.key" :to="{ path: '/demo', query: { view: item.key } }"
				:aria-current="section.key === item.key && !search ? 'page' : undefined" @click="search = ''">
				{{ item.label }}
			</NuxtLink>
		</nav>
		<label class="search">
			<span>Search by name or ID</span>
			<input v-model="search" type="search" placeholder="e.g. 123 or DEMO-TX-001" />
		</label>
		<section aria-labelledby="results">
			<h2 id="results">{{ search ? "Search results" : section.label }}</h2>
			<p v-if="!records.length" role="status">{{ search ? "No matching records." : "No bookmarks yet." }}</p>
			<ul v-else>
				<li v-for="record in records" :key="record.id">
					<NuxtLink :to="{ path: '/demo', query: { view: search ? categories.find(category => category.records.some(item => item.id === record.id))?.key : section.key, record: record.id } }" @click="search = ''">
						<strong>{{ record.title }}</strong><span>{{ record.summary }}</span>
					</NuxtLink>
					<button type="button" :disabled="!mounted" :aria-pressed="saved.includes(record.id)" @click="toggleBookmark(record.id)">
						{{ saved.includes(record.id) ? "Remove bookmark" : "Bookmark" }}
					</button>
				</li>
			</ul>
		</section>
		<section v-if="selected" aria-labelledby="details">
			<h2 id="details">{{ selected.title }}</h2>
			<dl><template v-for="(value, key) in selected.fields" :key="key"><dt>{{ key }}</dt><dd>{{ value }}</dd></template></dl>
		</section>
	</main>
</template>

<style scoped>
.demo { width: min(100%, 58rem); margin-inline: auto; padding: clamp(1rem, 5vw, 4rem) 1rem; color: #edf3ff; line-height: 1.55; }
header { margin-bottom: 1.5rem; }
h1 { font-size: clamp(2rem, 7vw, 3.5rem); letter-spacing: -.045em; line-height: 1.1; margin: .4rem 0 .65rem; }
h2 { font-size: 1.25rem; margin: 0 0 .7rem; }
.label { color: #91c2ff; font-weight: 700; }
header p:last-child, li span { color: #bac8df; }
nav { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1.15rem; }
nav a, button { color: inherit; border: 1px solid #546684; border-radius: .5rem; padding: .55rem .8rem; min-height: 44px; }
nav a[aria-current="page"] { background: #28456b; border-color: #95bdff; }
.search { display: grid; gap: .35rem; max-width: 30rem; }
input { min-height: 44px; border: 1px solid #546684; border-radius: .5rem; padding: .65rem; color: inherit; background: #182338; }
section { margin-top: 1rem; border: 1px solid #3a4b67; border-radius: .7rem; padding: 1rem; background: #151e30; }
ul { list-style: none; padding: 0; margin: 0; }
li { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .65rem; padding-block: .5rem; }
li a { display: grid; gap: .15rem; text-decoration: underline; text-underline-offset: .22rem; }
button:disabled { opacity: .65; }
button { background: #22314b; cursor: pointer; }
dl { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: .5rem; overflow-wrap: anywhere; }
dd { margin: 0; }
:focus-visible { outline: 2px solid #95bdff; outline-offset: 3px; }
</style>

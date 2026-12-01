<script lang="ts">
	import type { PageData } from './$types';
	import PageHero from '$lib/components/PageHero.svelte';
	import TreePricingChart from '$lib/components/TreePricingChart.svelte';
	import { getTreeSeasonDates, formatSlashDate } from '$lib/holiday-dates';

	let { data }: { data: PageData } = $props();

	const season = getTreeSeasonDates();
	const lastDaySlash = formatSlashDate(season.southLotCloser);
</script>

<svelte:head>
	<title>South Lot – The Russell Farm</title>
	<meta
		name="description"
		content={`Cut-your-own or pre-cut Christmas trees (when available) in the South Lot at The Russell Farm. From $${data.treePrice.toFixed(
			0
		)} per tree (under 8′), no reservation required.`}
	/>
</svelte:head>

<PageHero>
	<h1>South Lot</h1>
	<p>Pre-cut trees (when available) or cut-your-own — no wagon ride</p>
	<p class="heroHours">
		Fridays 12–4 PM · Saturdays &amp; Sundays 10 AM–4 PM<br />
		Last day open: Saturday {lastDaySlash}
	</p>
</PageHero>

<section class="sectionWhite">
	<div class="container contentBlock">
		<p class="priceLead">
			${data.treePrice.toFixed(0)} per tree <span class="priceNote">(under 8′)</span>
		</p>
		<div class="pricingChart">
			<TreePricingChart
				basePrice={data.treePrice}
				overagePerFoot={data.treeOveragePerFoot}
				experiencePrice={data.experiencePrice}
			/>
		</div>
		<p>
			The South Lot is perfect if you'd like to skip the wagon ride and head straight to the trees.
			Choose from pre-cut trees at the barn (when available) or walk out and cut your own in the
			South Lot.
		</p>
		<p>
			Same great trees — Balsam fir and Fraser fir — at a lower price when you don't need the full
			wagon experience.
		</p>
		<div class="visitInfo">
			<p>
				<strong>No reservation required</strong> — just stop by during open hours. Our South Lot is
				located in Starksboro, directly across from Ireland Rd. on Highway VT-116, 1 mile SOUTH of
				the farm heading towards Bristol. For the full wagon ride experience, book online.
			</p>
			<p>
				<strong>Questions?</strong>
				<a href="tel:802-373-2032">Brandon: 802-373-2032</a>
			</p>
		</div>
		<div class="btnRow">
			<a href="/book" class="btn btnPrimary">Book the Wagon Experience</a>
			<a href="/christmas-trees" class="btn btnSecondary">See All Tree Options</a>
		</div>
	</div>
</section>

<style>
	.sectionWhite {
		padding: 4rem 0;
		background: var(--color-white);
	}

	.contentBlock {
		max-width: 640px;
	}

	.heroHours {
		margin-top: 0.75rem;
		font-size: 0.95rem;
		line-height: 1.55;
		opacity: 0.92;
	}

	.priceLead {
		font-family: var(--font-serif);
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--color-forest);
		margin-bottom: 0.75rem;
	}

	.priceNote {
		font-family: var(--font-sans);
		font-size: 0.95rem;
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.pricingChart {
		margin-bottom: 1.5rem;
	}

	.contentBlock p {
		color: var(--color-text-muted);
		line-height: 1.75;
		margin-bottom: 1.25rem;
	}

	.visitInfo {
		margin: 0.25rem 0 1.5rem;
		padding: 1rem 1.15rem;
		background: var(--color-cream);
		border-radius: var(--radius);
	}

	.visitInfo p {
		margin-bottom: 0.75rem;
	}

	.visitInfo p:last-child {
		margin-bottom: 0;
	}

	.visitInfo a {
		color: var(--color-forest);
		font-weight: 600;
		text-decoration: none;
	}

	.visitInfo a:hover {
		text-decoration: underline;
	}

	.btnRow {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
		margin-top: 0.5rem;
	}
</style>

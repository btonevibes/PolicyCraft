<script lang="ts">
	import { extent, ticks } from 'd3-array';
	import { scaleLinear } from 'd3-scale';
	import { line } from 'd3-shape';
	import { buildResearchSeries } from '$lib/research-series.js';

	type Point = { year: number; state: string; value: number | null; raw: string };
	type NumericPoint = Point & { value: number };

	export let rows: Point[] = [];
	export let title: string;
	export let view: string;
	export let year: string;
	export let states: string[];
	export let stateNames: Record<string, string>;
	export let unitInterval = false;

	const colors = ['#086275', '#8d431c'];
	const patterns = ['', '7 4'];
	const height = 214;
	let width = 0;

	$: groups = buildResearchSeries(rows, states, view === 'year' ? Number(year) : null);
	$: points = groups.flatMap((group) => group.points);
	$: multiple = groups.some((group) => group.hasMultiple);
	$: [start = 0, end = 1] = extent(points, (point) => point.year);
	$: [low = 0, high = 1] = extent(points, (point) => point.value);
	$: left = Math.min(88, Math.max(48, width * 0.16));
	$: right = Math.max(left + 1, width - 24);
	$: x = scaleLinear()
		.domain(start === end ? [start - 1, end + 1] : [start, end])
		.range([left + 10, right - 10]);
	$: y = scaleLinear()
		.domain(
			unitInterval && low >= 0 && high <= 1
				? [0, 1]
				: [Math.min(0, low), Math.max(0, high) || (low === 0 ? 1 : 0)]
		)
		.nice(4)
		.range([height - 34, 19]);
	$: yearTicks =
		start === end ? [start] : ticks(start, end, width < 480 ? 3 : 6).filter(Number.isInteger);
	$: trend = line<NumericPoint | null>()
		.defined((point) => point !== null)
		.x((point) => x(point!.year))
		.y((point) => y(point!.value));
	$: barScale = scaleLinear().domain(y.domain()).range([0, 100]);

	function dotOffset(index: number, count: number) {
		return count === 1 ? 0 : (index / (count - 1) - 0.5) * 16;
	}
</script>

{#if !points.length}
	<p class="empty">No numeric values for this selection.</p>
{:else if view === 'timeline'}
	<div class="timeline" bind:clientWidth={width}>
		<div class="legend" aria-label="States">
			{#each groups as group, i (group.state)}
				{#if group.points.length}
					<span>
						<span class="key" class:square={i === 1} style:--series={colors[i]} aria-hidden="true"
						></span>
						{stateNames[group.state] || group.state}
					</span>
				{/if}
			{/each}
		</div>
		{#if width > 0}
			<svg
				{width}
				{height}
				role="img"
				aria-label={title + ' over time'}
				aria-describedby="source-values-note"
			>
				{#each y.ticks(4) as tick}
					<line x1={left} x2={right} y1={y(tick)} y2={y(tick)} class="gridline" />
					<text x={left - 7} y={y(tick) + 5} text-anchor="end"
						>{Math.abs(tick) >= 10000
							? y.tickFormat(4, '~s')(tick)
							: Number(tick.toPrecision(4))}</text
					>
				{/each}
				{#if Number(year) >= start && Number(year) <= end}
					<line
						x1={x(Number(year))}
						x2={x(Number(year))}
						y1="19"
						y2={height - 34}
						class="selected-year"
					/>
				{/if}
				{#each yearTicks as tick}
					<text x={x(tick)} y={height - 8} text-anchor="middle">{tick}</text>
				{/each}
				{#each groups as group, stateIndex (group.state)}
					<path
						d={trend(group.linePoints) || ''}
						fill="none"
						stroke={colors[stateIndex]}
						stroke-width="2.5"
						stroke-dasharray={patterns[stateIndex]}
					/>
					{#each group.years as [pointYear, observations]}
						{#each observations as point, i}
							{@const px = x(pointYear) + dotOffset(i, observations.length)}
							{@const py = y(point.value)}
							{@const pointLabel = `${stateNames[group.state] || group.state}, ${pointYear}: ${point.raw}`}
							{#if stateIndex === 1}
								<rect
									x={px - 4}
									y={py - 4}
									width="8"
									height="8"
									fill={colors[stateIndex]}
									stroke="white"
									stroke-width="1"
								>
									<title>{pointLabel}</title>
								</rect>
							{:else}
								<circle
									cx={px}
									cy={py}
									r="4.5"
									fill={colors[stateIndex]}
									stroke="white"
									stroke-width="1"
								>
									<title>{pointLabel}</title>
								</circle>
							{/if}
						{/each}
					{/each}
				{/each}
			</svg>
		{/if}
		{#if multiple}
			<p class="plot-note">
				Multiple records in a year are shown as separate marks, slightly offset.
			</p>
		{/if}
	</div>
{:else}
	<div class="bars" aria-label={title + ' for ' + year}>
		{#each groups as group, i (group.state)}
			{#if group.points.length}
				<div class="bar-group">
					<strong>{stateNames[group.state] || group.state}</strong>
					{#each group.points as point}
						<div class="bar-row">
							<div class="bar-track" aria-hidden="true">
								<span class="zero" style:left={barScale(0) + '%'}></span>
								<div
									class="bar"
									style:background={colors[i]}
									style:left={Math.min(barScale(0), barScale(point.value)) + '%'}
									style:width={Math.abs(barScale(point.value) - barScale(0)) + '%'}
								></div>
							</div>
							<span class="bar-value" title={point.raw}>{Number(point.value.toPrecision(6))}</span>
						</div>
					{/each}
				</div>
			{/if}
		{/each}
	</div>
{/if}

<style>
	.timeline {
		width: 100%;
		min-width: 0;
	}
	svg {
		display: block;
		max-width: 100%;
	}
	text {
		font-size: 16px;
		fill: #243e49;
		font-variant-numeric: tabular-nums;
	}
	.gridline {
		stroke: #d7e2e5;
	}
	.selected-year {
		stroke: #78939d;
		stroke-dasharray: 3 4;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
		margin: 4px 0 3px;
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.legend .key {
		width: 10px;
		height: 10px;
		background: var(--series);
		border-radius: 50%;
	}
	.legend .square {
		border-radius: 0;
	}
	.plot-note,
	.empty {
		color: #425d68;
		margin: 4px 0 0;
	}
	.bars {
		display: grid;
		gap: 12px;
		padding-top: 5px;
	}
	.bar-group {
		display: grid;
		gap: 5px;
	}
	.bar-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(65px, auto);
		gap: 10px;
		align-items: center;
	}
	.bar-track {
		position: relative;
		height: 16px;
		background: #edf3f4;
	}
	.zero {
		position: absolute;
		inset-block: 0;
		width: 1px;
		background: #516d75;
	}
	.bar {
		position: absolute;
		inset-block: 0;
	}
	.bar-value {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>

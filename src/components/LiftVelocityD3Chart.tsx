import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Download, Wind } from 'lucide-react';
import type {
  InternalLiftMetrics,
  InternalLiftParams,
  VelocitySweepPoint,
} from '../types/aerodynamics';

interface LiftVelocityD3ChartProps {
  params: InternalLiftParams;
  metrics: InternalLiftMetrics;
  onExportCurve?: (format: 'json' | 'csv') => void;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function computeInstantLiftAtVelocity(
  velocityMs: number,
  params: InternalLiftParams
): VelocitySweepPoint {
  const areaM2 = clamp(params.nozzleAreaCm2, 120, 1200) / 10_000;
  const rho = clamp(params.airDensityKgM3, 0.85, 1.35);
  const plenumKpa = clamp(params.plenumPressureKpa, 0.5, 28);
  const pitchDeg = clamp(params.statorPitchDeg, 2, 28);
  const diffuserRatio = clamp(params.diffuserExpansionRatio, 1.05, 2.2);

  const pitchRad = (pitchDeg * Math.PI) / 180;
  const plenumStabilizationDeg = Math.min(4.5, plenumKpa * 0.25);
  const effectiveStallDeg = 18.0 + plenumStabilizationDeg;
  const overStall = Math.max(0, pitchDeg - effectiveStallDeg);
  const attachmentRatio = clamp(
    0.98 - Math.pow(overStall / 9.5, 1.85) - Math.max(0, diffuserRatio - 1.75) * 0.22,
    0.34,
    0.992
  );

  const massFlowKgPerSec = rho * areaM2 * velocityMs * Math.sqrt(diffuserRatio * 0.88);
  const dynamicPressurePa = 0.5 * rho * velocityMs * velocityMs;
  const effectiveDeltaPa = plenumKpa * 1000 * (0.78 + 0.14 * Math.min(diffuserRatio, 1.8));

  const momentumLiftN = massFlowKgPerSec * velocityMs * Math.sin(pitchRad) * 1.68 * attachmentRatio;
  const pressureLiftN =
    effectiveDeltaPa * areaM2 * (0.62 + 0.35 * Math.sin(pitchRad)) * attachmentRatio;
  const netLiftForceN = Math.max(5, momentumLiftN + pressureLiftN);

  const clProxy = netLiftForceN / Math.max(1, dynamicPressurePa * areaM2 * 4.2);
  const cd0 = 0.042 + 0.015 * Math.max(0, diffuserRatio - 1.3);
  const inducedCd = (clProxy * clProxy) / (Math.PI * 3.8 * 0.86);
  const stallCd = Math.pow(overStall / 8.0, 2) * 0.35;
  const axialDragN = Math.max(2, dynamicPressurePa * areaM2 * 3.4 * (cd0 + inducedCd + stallCd));

  return {
    velocityMs,
    liftN: +netLiftForceN.toFixed(1),
    dragN: +axialDragN.toFixed(1),
    ldRatio: +(netLiftForceN / axialDragN).toFixed(2),
    dynamicPressurePa: Math.round(dynamicPressurePa),
  };
}

export function buildVelocityCurvePoints(params: InternalLiftParams): VelocitySweepPoint[] {
  const pts: VelocitySweepPoint[] = [];
  for (let v = 15; v <= 140; v += 2.5) {
    pts.push(computeInstantLiftAtVelocity(v, params));
  }
  return pts;
}

export const LiftVelocityD3Chart: React.FC<LiftVelocityD3ChartProps> = ({
  params,
  metrics,
  onExportCurve,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [chartWidth, setChartWidth] = useState<number>(680);
  const [showDragSeries, setShowDragSeries] = useState<boolean>(true);
  const [hoverPoint, setHoverPoint] = useState<VelocitySweepPoint | null>(null);

  // Compute instantaneous 60fps velocity curve (matching server physics) so sliders animate seamlessly in D3
  const curveData = useMemo<VelocitySweepPoint[]>(
    () => buildVelocityCurvePoints(params),
    [
      params.plenumPressureKpa,
      params.statorPitchDeg,
      params.diffuserExpansionRatio,
      params.nozzleAreaCm2,
      params.airDensityKgM3,
    ]
  );

  const activeOperatingPoint = useMemo<VelocitySweepPoint>(
    () => computeInstantLiftAtVelocity(params.ductVelocityMs, params),
    [params]
  );

  // Track responsive container width cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(320, Math.floor(el.clientWidth));
      if (next > 0) setChartWidth(next);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Render & smoothly update D3.js scales, axes, curves, gradient area, operating marker & crosshair overlay
  useEffect(() => {
    const svgNode = svgRef.current;
    if (!svgNode || curveData.length === 0) return;

    const width = chartWidth;
    const height = 250;
    const margin = { top: 18, right: 24, bottom: 38, left: 60 };
    const innerWidth = Math.max(120, width - margin.left - margin.right);
    const innerHeight = Math.max(80, height - margin.top - margin.bottom);

    const svg = d3.select(svgNode);
    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('width', width).attr('height', height);

    const xScale = d3.scaleLinear().domain([15, 140]).range([0, innerWidth]);
    const maxLift = d3.max<VelocitySweepPoint, number>(curveData, (d) => d.liftN) ?? 1500;
    const maxDrag = showDragSeries
      ? (d3.max<VelocitySweepPoint, number>(curveData, (d) => d.dragN) ?? 0)
      : 0;
    const yMax = Math.max(250, Math.max(maxLift, maxDrag) * 1.12);
    const yScale = d3.scaleLinear().domain([0, yMax]).nice().range([innerHeight, 0]);

    // Ensure one-time structural defs & groups exist so transitions preserve DOM nodes smoothly
    let defs = svg.select<SVGDefsElement>('defs.d3-aero-defs');
    if (defs.empty()) {
      defs = svg.append('defs').attr('class', 'd3-aero-defs');
      const grad = defs
        .append('linearGradient')
        .attr('id', 'neoxz-d3-lift-area-grad')
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '0%')
        .attr('y2', '100%');
      grad.append('stop').attr('offset', '0%').attr('stop-color', '#10b981').attr('stop-opacity', 0.26);
      grad.append('stop').attr('offset', '100%').attr('stop-color', '#10b981').attr('stop-opacity', 0.01);
    }

    let rootG = svg.select<SVGGElement>('g.d3-aero-root');
    if (rootG.empty()) {
      rootG = svg
        .append('g')
        .attr('class', 'd3-aero-root')
        .attr('transform', `translate(${margin.left},${margin.top})`);

      rootG.append('g').attr('class', 'd3-grid-y');
      rootG.append('g').attr('class', 'd3-grid-x');
      rootG.append('path').attr('class', 'd3-lift-area').attr('fill', 'url(#neoxz-d3-lift-area-grad)');
      rootG
        .append('path')
        .attr('class', 'd3-drag-line')
        .attr('fill', 'none')
        .attr('stroke', '#38bdf8')
        .attr('stroke-width', 1.75)
        .attr('stroke-dasharray', '5 3');
      rootG
        .append('path')
        .attr('class', 'd3-lift-line')
        .attr('fill', 'none')
        .attr('stroke', '#10b981')
        .attr('stroke-width', 2.4);

      rootG.append('g').attr('class', 'd3-axis-x');
      rootG.append('g').attr('class', 'd3-axis-y');

      rootG
        .append('text')
        .attr('class', 'd3-xlabel')
        .attr('fill', '#94a3b8')
        .attr('font-size', '10px')
        .attr('text-anchor', 'middle');
      rootG
        .append('text')
        .attr('class', 'd3-ylabel')
        .attr('fill', '#94a3b8')
        .attr('font-size', '10px')
        .attr('text-anchor', 'middle')
        .attr('transform', 'rotate(-90)');

      // Active operating point group
      const opGroup = rootG.append('g').attr('class', 'd3-op-marker');
      opGroup
        .append('line')
        .attr('class', 'd3-op-vline')
        .attr('stroke', 'rgba(248, 250, 252, 0.32)')
        .attr('stroke-dasharray', '3 3');
      opGroup
        .append('line')
        .attr('class', 'd3-op-hline')
        .attr('stroke', 'rgba(16, 185, 129, 0.28)')
        .attr('stroke-dasharray', '3 3');
      opGroup
        .append('circle')
        .attr('class', 'd3-op-ring')
        .attr('r', 8)
        .attr('fill', 'rgba(16, 185, 129, 0.18)');
      opGroup
        .append('circle')
        .attr('class', 'd3-op-dot')
        .attr('r', 4.5)
        .attr('fill', '#10b981')
        .attr('stroke', '#070c17')
        .attr('stroke-width', 1.75);

      // Hover crosshair group
      const hoverG = rootG
        .append('g')
        .attr('class', 'd3-hover-group')
        .style('display', 'none');
      hoverG
        .append('line')
        .attr('class', 'd3-hover-line')
        .attr('stroke', 'rgba(56, 189, 248, 0.55)')
        .attr('stroke-width', 1);
      hoverG
        .append('circle')
        .attr('class', 'd3-hover-lift-dot')
        .attr('r', 4)
        .attr('fill', '#34d399')
        .attr('stroke', '#070c17')
        .attr('stroke-width', 1.5);
      hoverG
        .append('circle')
        .attr('class', 'd3-hover-drag-dot')
        .attr('r', 3.5)
        .attr('fill', '#38bdf8')
        .attr('stroke', '#070c17')
        .attr('stroke-width', 1.5);

      rootG
        .append('rect')
        .attr('class', 'd3-overlay-capture')
        .attr('fill', 'transparent')
        .style('cursor', 'crosshair');
    } else {
      rootG.attr('transform', `translate(${margin.left},${margin.top})`);
    }

    // Horizontal & vertical gridlines
    const yGrid = d3.axisLeft(yScale).ticks(5).tickSize(-innerWidth).tickFormat(() => '');
    rootG.select<SVGGElement>('.d3-grid-y').call(yGrid);
    rootG
      .selectAll('.d3-grid-y line')
      .attr('stroke', 'rgba(148, 163, 184, 0.12)')
      .attr('stroke-dasharray', '3 3');
    rootG.selectAll('.d3-grid-y path').attr('stroke', 'none');

    const xGrid = d3.axisBottom(xScale).ticks(7).tickSize(-innerHeight).tickFormat(() => '');
    rootG
      .select<SVGGElement>('.d3-grid-x')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xGrid);
    rootG
      .selectAll('.d3-grid-x line')
      .attr('stroke', 'rgba(148, 163, 184, 0.08)');
    rootG.selectAll('.d3-grid-x path').attr('stroke', 'none');

    // Axes
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(7)
      .tickFormat((d) => `${Number(d)} m/s`);
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(5)
      .tickFormat((d) => `${d3.format(',.0f')(Number(d))}`);

    const xAxisG = rootG
      .select<SVGGElement>('.d3-axis-x')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis);
    xAxisG.selectAll('text').attr('fill', '#94a3b8').attr('font-size', '10px');
    xAxisG.selectAll('line, path').attr('stroke', '#334155');

    const yAxisG = rootG.select<SVGGElement>('.d3-axis-y').call(yAxis);
    yAxisG.selectAll('text').attr('fill', '#94a3b8').attr('font-size', '10px');
    yAxisG.selectAll('line, path').attr('stroke', '#334155');

    rootG
      .select('.d3-xlabel')
      .attr('x', innerWidth / 2)
      .attr('y', innerHeight + 32)
      .text('Duct Airspeed Velocity (m/s)');

    rootG
      .select('.d3-ylabel')
      .attr('x', -innerHeight / 2)
      .attr('y', -46)
      .text('Force (N)');

    // Path generators
    const liftLine = d3
      .line<VelocitySweepPoint>()
      .x((d) => xScale(d.velocityMs))
      .y((d) => yScale(d.liftN))
      .curve(d3.curveMonotoneX);

    const dragLine = d3
      .line<VelocitySweepPoint>()
      .x((d) => xScale(d.velocityMs))
      .y((d) => yScale(d.dragN))
      .curve(d3.curveMonotoneX);

    const liftArea = d3
      .area<VelocitySweepPoint>()
      .x((d) => xScale(d.velocityMs))
      .y0(innerHeight)
      .y1((d) => yScale(d.liftN))
      .curve(d3.curveMonotoneX);

    const transitionDuration = 120;
    rootG
      .select<SVGPathElement>('.d3-lift-area')
      .datum(curveData)
      .transition()
      .duration(transitionDuration)
      .ease(d3.easeCubicOut)
      .attr('d', liftArea);

    rootG
      .select<SVGPathElement>('.d3-lift-line')
      .datum(curveData)
      .transition()
      .duration(transitionDuration)
      .ease(d3.easeCubicOut)
      .attr('d', liftLine);

    rootG
      .select<SVGPathElement>('.d3-drag-line')
      .datum(curveData)
      .style('opacity', showDragSeries ? 0.9 : 0)
      .transition()
      .duration(transitionDuration)
      .ease(d3.easeCubicOut)
      .attr('d', dragLine);

    // Operating point marker (snaps immediately for responsive slider scrubbing)
    const opX = xScale(activeOperatingPoint.velocityMs);
    const opY = yScale(activeOperatingPoint.liftN);
    const opColor = metrics.stallWarning ? '#f59e0b' : '#10b981';

    rootG
      .select('.d3-op-vline')
      .attr('x1', opX)
      .attr('x2', opX)
      .attr('y1', 0)
      .attr('y2', innerHeight);
    rootG
      .select('.d3-op-hline')
      .attr('x1', 0)
      .attr('x2', opX)
      .attr('y1', opY)
      .attr('y2', opY);
    rootG.select('.d3-op-ring').attr('cx', opX).attr('cy', opY);
    rootG
      .select('.d3-op-dot')
      .attr('cx', opX)
      .attr('cy', opY)
      .attr('fill', opColor);

    // Bisector hover handling
    const bisectV = d3.bisector<VelocitySweepPoint, number>((d) => d.velocityMs).center;
    const hoverG = rootG.select('.d3-hover-group');

    rootG
      .select<SVGRectElement>('.d3-overlay-capture')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .on('mouseenter', () => {
        hoverG.style('display', null);
      })
      .on('mouseleave', () => {
        hoverG.style('display', 'none');
        setHoverPoint(null);
      })
      .on('mousemove', (event: MouseEvent) => {
        const [mx] = d3.pointer(event);
        const hoveredV = xScale.invert(clamp(mx, 0, innerWidth));
        const idx = bisectV(curveData, hoveredV);
        const pt = curveData[clamp(idx, 0, curveData.length - 1)];
        if (!pt) return;

        const hx = xScale(pt.velocityMs);
        hoverG.select('.d3-hover-line').attr('x1', hx).attr('x2', hx).attr('y1', 0).attr('y2', innerHeight);
        hoverG.select('.d3-hover-lift-dot').attr('cx', hx).attr('cy', yScale(pt.liftN));
        hoverG
          .select('.d3-hover-drag-dot')
          .style('display', showDragSeries ? null : 'none')
          .attr('cx', hx)
          .attr('cy', yScale(pt.dragN));

        setHoverPoint(pt);
      });
  }, [chartWidth, curveData, activeOperatingPoint, showDragSeries, metrics.stallWarning]);

  const readout = hoverPoint || activeOperatingPoint;

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 text-slate-300">
          <Wind className="w-4 h-4 text-emerald-400" />
          <span>Lift Force vs. Velocity Curve (D3.js Real-Time · 15–140 m/s)</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="text-emerald-400">Lift (N)</span>
          <button
            type="button"
            onClick={() => setShowDragSeries((prev) => !prev)}
            className={`cursor-pointer transition-colors ${
              showDragSeries ? 'text-sky-400' : 'text-slate-500 line-through'
            }`}
            title="Toggle axial drag comparison curve"
          >
            Axial Drag (N)
          </button>
          <span className="text-slate-400 tabular-nums">
            Pitch {params.statorPitchDeg}° · Plenum {params.plenumPressureKpa} kPa
          </span>
          {onExportCurve && (
            <div className="inline-flex items-center gap-1 border-l border-slate-800 pl-3">
              <button
                type="button"
                onClick={() => onExportCurve('csv')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                title="Download Lift vs. Velocity curve data as CSV"
              >
                <Download className="w-3 h-3 text-emerald-400" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => onExportCurve('json')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                title="Download Lift vs. Velocity curve data as JSON"
              >
                <Download className="w-3 h-3 text-sky-400" />
                <span>JSON</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Interactive D3 Readout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2 text-[11px] font-mono tabular-nums">
        <span className="text-slate-400">
          {hoverPoint ? 'Probe Inspection' : 'Active Airfoil Operating Point'}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-white">
            V = <strong>{readout.velocityMs.toFixed(1)}</strong> m/s
          </span>
          <span className="text-emerald-400">
            Lift = <strong>{readout.liftN.toLocaleString()}</strong> N ({(readout.liftN / 9.80665).toFixed(1)} kgf)
          </span>
          <span className="text-sky-400">
            Drag = <strong>{readout.dragN.toLocaleString()}</strong> N
          </span>
          <span className="text-amber-300">
            L/D = <strong>{readout.ldRatio}</strong>
          </span>
          <span className="text-slate-400">
            q∞ = <strong>{readout.dynamicPressurePa.toLocaleString()}</strong> Pa
          </span>
        </div>
      </div>

      <div ref={containerRef} className="w-full rounded-lg border border-slate-800 bg-[#070c17] p-1">
        <svg ref={svgRef} className="w-full h-[250px] block font-mono select-none" />
      </div>
    </div>
  );
};

export default LiftVelocityD3Chart;

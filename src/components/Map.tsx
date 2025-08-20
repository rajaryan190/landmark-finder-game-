import React, { useState, useEffect, useRef, useMemo } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { CountryFeature } from '../types';
import { ZoomIn, ZoomOut, Maximize2, Search, X, Loader2 } from 'lucide-react';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, D3ZoomEvent } from 'd3-zoom';
import { getCountryCentroid } from '../utils/helpers';
import { FeatureCollection } from 'geojson';
import { Topology } from 'topojson-specification';
import { gameData } from '../data/gameData';

interface GameMapProps {
  onCountryClick: (countryName: string, clickedCountryCentroid: [number, number] | null) => void;
  revealedCountries: string[];
  correctCountry: string;
  justRevealedCountry: string | null;
  gameScope: 'worldwide' | 'continent';
  selectedContinent: string | null;
}

// --- We will always use the detailed 50m map now ---
const MAP_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json';

const countryToContinentMap = new Map<string, string>();
gameData.forEach(item => {
  countryToContinentMap.set(item.country, item.continent as string);
});

export const GameMap: React.FC<GameMapProps> = ({
  onCountryClick,
  revealedCountries,
  justRevealedCountry,
  gameScope,
  selectedContinent,
}) => {
  const [mapFeatures, setMapFeatures] = useState<CountryFeature[] | null>(null);
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomBehaviorRef = useRef<ReturnType<typeof zoom<SVGSVGElement, unknown>> | null>(null);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchedCountryFeature, setSearchedCountryFeature] = useState<CountryFeature | null>(null);
  
  useEffect(() => {
    setMapFeatures(null);

    fetch(MAP_URL)
      .then(response => response.json())
      .then((topology: Topology) => {
        const geojsonData = feature(topology, topology.objects.countries) as FeatureCollection;
        const features = geojsonData.features as CountryFeature[];

        // Enrich the data with our continent info, but DO NOT filter the array.
        // We want to draw all countries.
        features.forEach(f => {
          if (f.properties.name === 'United States') { f.properties.name = 'United States of America'; }
          if (f.properties.name === 'Dem. Rep. Congo') { f.properties.name = 'Congo, DRC'; }
          if (f.properties.name === 'Bosnia and Herz.') { f.properties.name = 'Bosnia and Herzegovina'; }
          
          const continent = countryToContinentMap.get(f.properties.name);
          if (continent) {
            f.properties.continent = continent;
          }
        });
        
        setMapFeatures(features);
      })
      .catch(error => {
        console.error("Error loading map data:", error);
        setMapFeatures([]);
      });
  }, []); // --- This useEffect now only runs once to load the map data ---

  const width = 800;
  const height = 400;

  // --- The projection is now always a static world view ---
  const projection = useMemo(() => {
    return geoMercator().scale(140).translate([width / 2, height / 1.5]);
  }, []);

  const pathGenerator = geoPath().projection(projection);

  useEffect(() => {
    if (!svgRef.current || !gRef.current) return;
    const svg = select(svgRef.current);
    const g = select(gRef.current);

    const zoomed = (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
      g.attr('transform', event.transform.toString());
      g.selectAll<SVGPathElement, CountryFeature>('path')
       .attr('stroke-width', (d) => {
          // --- Give active countries a slightly thicker stroke ---
          const isActive = gameScope === 'worldwide' || d.properties.continent === selectedContinent;
          return isActive ? 0.8 / event.transform.k : 0.5 / event.transform.k;
       });
    };

    const d3ZoomInstance = zoom<SVGSVGElement, unknown>().scaleExtent([1, 10]).on('zoom', zoomed);
    svg.call(d3ZoomInstance);
    zoomBehaviorRef.current = d3ZoomInstance;
    
    // Reset zoom when the continent changes, not the whole map
    svg.call(d3ZoomInstance.transform, zoomIdentity);

    return () => { svg.on('.zoom', null); };
  }, [gameScope, selectedContinent]);

  const handleZoomIn = () => zoomBehaviorRef.current && select(svgRef.current).transition().duration(250).call(zoomBehaviorRef.current.scaleBy, 1.3);
  const handleZoomOut = () => zoomBehaviorRef.current && select(svgRef.current).transition().duration(250).call(zoomBehaviorRef.current.scaleBy, 1 / 1.3);
  const handleReset = () => {
    setSearchTerm('');
    setSearchedCountryFeature(null);
    if (zoomBehaviorRef.current && svgRef.current) {
        select(svgRef.current).transition().duration(750).call(zoomBehaviorRef.current.transform, zoomIdentity);
    }
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const term = event.target.value;
    setSearchTerm(term);
    if (term.trim() === '' || !mapFeatures) {
      setSearchedCountryFeature(null);
      return;
    }
    const found = mapFeatures.find(c => c.properties.name.toLowerCase().includes(term.toLowerCase()));
    setSearchedCountryFeature(found || null);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setSearchedCountryFeature(null);
  };
  
  if (!mapFeatures) return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-700 text-slate-300">
      <Loader2 size={32} className="animate-spin mb-4" />
      Loading Map...
    </div>
  );
  if (mapFeatures.length === 0) return <div className="w-full h-full flex items-center justify-center bg-slate-700 text-red-400">Error loading map data. Please try again.</div>;

  const controlButtons = [
      { handler: handleZoomIn, label: 'Zoom in', Icon: ZoomIn },
      { handler: handleZoomOut, label: 'Zoom out', Icon: ZoomOut },
      { handler: handleReset, label: 'Reset view', Icon: Maximize2 },
  ];

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-slate-700/50">
      <div className="p-3 sm:p-4 z-10 shrink-0">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <h2 className="text-lg sm:text-xl font-semibold text-white drop-shadow-md text-center sm:text-left">
                Click on the correct country
            </h2>
            <div className="relative w-full sm:w-auto sm:max-w-xs">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Search for a country..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="w-full p-2 pl-10 pr-8 bg-slate-800/80 border border-slate-600 rounded-lg shadow-sm text-white focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-shadow focus:outline-none"
                aria-label="Search for a country"
              />
              {searchTerm && (
                <button onClick={clearSearch} className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 rounded-full" aria-label="Clear search">
                  <X size={18} />
                </button>
              )}
            </div>
        </div>
      </div>

      <div className="relative flex-grow w-full h-full overflow-hidden">
        <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="absolute top-0 left-0 w-full h-full cursor-grab active:cursor-grabbing">
          <g ref={gRef}>
            {mapFeatures.map((country) => {
              const countryName = country.properties.name;

              // --- This is the core logic change ---
              // An "active" country is one that's part of the current challenge.
              const isActive = gameScope === 'worldwide' || (country.properties.continent === selectedContinent);

              const isRevealed = revealedCountries.includes(countryName);
              const isJustRevealed = justRevealedCountry === countryName;
              const isHovered = hoveredCountry === countryName;
              const isSearched = searchedCountryFeature?.properties.name === countryName;

              // --- [MODIFIED] Conditionally set styles based on whether the country is active ---
              let fill;
              let stroke;

              if (isActive) {
                // The primary change: The default fill for an active country is now much lighter,
                // making the entire continent stand out.
                fill = '#64748b'; // slate-500, a noticeable but neutral color for the active continent.
                stroke = '#475569'; // slate-600, a less prominent border to keep focus on the fill.

                // The following overrides remain in place for interactivity.
                // The order is important: revealed > searched > hovered.
                if (isRevealed) {
                    fill = '#22c55e'; // green-500
                } else if (isSearched) {
                    fill = '#f59e0b'; // amber-500
                } else if (isHovered) {
                    fill = '#60a5fa'; // blue-400
                }
              } else {
                // Inactive countries are muted. No change here.
                fill = '#334155'; // slate-700
                stroke = '#1e293b'; // slate-800
              }

              return (
                <path
                  key={country.properties.name}
                  d={pathGenerator(country) || ''}
                  fill={fill}
                  stroke={stroke}
                  // Make the country non-interactive if it's not part of the challenge
                  style={{ pointerEvents: isActive ? 'auto' : 'none' }}
                  className={isActive && isJustRevealed ? 'animate-pulse-green' : 'transition-colors duration-200'}
                  onClick={isActive ? () => {
                    const centroid = getCountryCentroid(country);
                    onCountryClick(countryName, centroid);
                    clearSearch();
                  } : undefined}
                  onMouseEnter={isActive ? () => setHoveredCountry(countryName) : undefined}
                  onMouseLeave={isActive ? () => setHoveredCountry(null) : undefined}
                  aria-label={countryName}
                />
              );
            })}
          </g>
        </svg>
      </div>
      
      <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
        {controlButtons.map(({ handler, label, Icon }) => (
          <button 
            key={label} 
            onClick={handler} 
            className="p-3 bg-slate-800/80 rounded-lg shadow-md hover:bg-slate-700 transition-colors text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-yellow-400" 
            title={label} 
            aria-label={label}
          >
            <Icon size={20} />
          </button>
        ))}
      </div>

      {hoveredCountry && !searchedCountryFeature && (
        <div className="absolute bottom-6 left-6 bg-black/75 text-white text-sm px-4 py-2 rounded-full shadow-lg backdrop-blur-sm z-20 pointer-events-none">
          {hoveredCountry}
        </div>
      )}
       {searchedCountryFeature && (
         <div className="absolute bottom-6 left-6 sm:left-auto sm:right-24 bg-amber-500/90 text-white text-sm px-4 py-2 rounded-full shadow-lg z-20 pointer-events-none">
           Found: {searchedCountryFeature.properties.name}
         </div>
       )}
    </div>
  );
};
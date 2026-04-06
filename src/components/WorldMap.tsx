import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Globe, Info, ExternalLink, X, RotateCcw, Download, User, ChevronDown, ChevronUp } from 'lucide-react';
import { getMostSearchedPersonality, getTrendingCountries, PersonalityData } from '../services/geminiService';
import { cn } from '../lib/utils';
import Markdown from 'react-markdown';
import { TrendingUp } from 'lucide-react';

const TrendingList: React.FC<{ onSelect: (country: string) => void }> = ({ onSelect }) => {
  const [trending, setTrending] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrending = async () => {
      const result = await getTrendingCountries();
      setTrending(result);
      setLoading(false);
    };
    fetchTrending();
  }, []);

  if (loading) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="absolute top-32 left-8 z-20 space-y-4"
    >
      <div className="flex items-center gap-2 text-xs font-bold text-zinc-500 uppercase tracking-widest">
        <TrendingUp className="w-3 h-3 text-indigo-500" />
        Trending Regions
      </div>
      <div className="flex flex-col gap-2">
        {trending.map((country) => (
          <button
            key={country}
            onClick={() => onSelect(country)}
            className="text-left px-3 py-1.5 bg-zinc-900/50 hover:bg-indigo-600/20 border border-zinc-800 hover:border-indigo-500/50 rounded-lg text-sm text-zinc-300 hover:text-white transition-all duration-200"
          >
            {country}
          </button>
        ))}
      </div>
    </motion.div>
  );
};

const MapPlaceholder: React.FC = () => {
  return (
    <div className="relative flex flex-col items-center justify-center gap-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, repeat: Infinity, repeatType: "reverse" }}
        className="relative"
      >
        {/* Wireframe Globe Placeholder */}
        <svg width="240" height="240" viewBox="0 0 240 240" className="text-indigo-500/20">
          <circle cx="120" cy="120" r="100" fill="none" stroke="currentColor" strokeWidth="1" />
          <ellipse cx="120" cy="120" rx="100" ry="30" fill="none" stroke="currentColor" strokeWidth="1" />
          <ellipse cx="120" cy="120" rx="30" ry="100" fill="none" stroke="currentColor" strokeWidth="1" />
          <line x1="20" y1="120" x2="220" y2="120" stroke="currentColor" strokeWidth="1" />
          <line x1="120" y1="20" x2="120" y2="220" stroke="currentColor" strokeWidth="1" />
          
          {/* Scanning Line */}
          <motion.line
            x1="20"
            y1="20"
            x2="220"
            y2="20"
            stroke="rgba(99, 102, 241, 0.5)"
            strokeWidth="2"
            animate={{ y1: [20, 220, 20], y2: [20, 220, 20] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />
        </svg>
        
        {/* Pulsing Dots */}
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-indigo-500 rounded-full"
            style={{
              top: `${20 + Math.random() * 60}%`,
              left: `${20 + Math.random() * 60}%`,
            }}
            animate={{ opacity: [0, 1, 0], scale: [0.5, 1.5, 0.5] }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.4,
              ease: "easeInOut",
            }}
          />
        ))}
      </motion.div>
      
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
          <span className="text-zinc-400 font-display font-medium tracking-widest uppercase text-sm">
            Initializing Global Grid
          </span>
        </div>
        <div className="w-48 h-1 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
          <motion.div
            className="h-full bg-indigo-500"
            animate={{ x: ["-100%", "100%"] }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
        </div>
      </div>
    </div>
  );
};

const WorldMap: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PersonalityData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const [mapLoading, setMapLoading] = useState(true);

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        const response = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json');
        const worldData = await response.json();
        setMapLoading(false);
        
        const width = 960;
        const height = 500;
      
        const projection = d3.geoEqualEarth()
          .scale(160)
          .translate([width / 2, height / 2]);
        
        const path = d3.geoPath().projection(projection);
        
        const svg = d3.select(svgRef.current);
        svg.selectAll('*').remove();

        const g = svg.append('g');

        const countries = topojson.feature(worldData, worldData.objects.countries) as any;

        g.selectAll('path')
          .data(countries.features)
          .enter()
          .append('path')
          .attr('d', path)
          .attr('class', 'country fill-zinc-800 stroke-zinc-700 hover:fill-indigo-600 transition-colors duration-200 cursor-pointer outline-none')
          .on('mouseenter', (event, d: any) => {
            setHoveredCountry(d.properties.name);
          })
          .on('mouseleave', () => {
            setHoveredCountry(null);
          })
          .on('click', async (event, d: any) => {
            const countryName = d.properties.name;
            setSelectedCountry(countryName);
            handleCountrySelect(countryName);
          });

        // Add zoom behavior
        const zoom = d3.zoom<SVGSVGElement, unknown>()
          .scaleExtent([1, 8])
          .on('zoom', (event) => {
            g.attr('transform', event.transform);
          });

        svg.call(zoom);
      } catch (err) {
        console.error('Error loading map data:', err);
        setMapLoading(false);
      }
    };

    fetchMapData();
  }, []);

  const handleCountrySelect = async (country: string) => {
    setLoading(true);
    setError(null);
    setData(null);
    setIsExpanded(false);
    try {
      const result = await getMostSearchedPersonality(country);
      setData(result);
    } catch (err) {
      setError('Failed to fetch data for this region. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!data || !selectedCountry) return;

    const headers = ['Country', 'Name', 'Search Percentage', 'Category', 'Description'];
    const row = [
      selectedCountry,
      data.name,
      `${data.searchPercentage}%`,
      data.category,
      data.description.replace(/"/g, '""') // Escape quotes for CSV
    ];

    const csvContent = [
      headers.join(','),
      row.map(field => `"${field}"`).join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedCountry}_personality_data.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="relative w-full h-screen flex flex-col items-center justify-center bg-zinc-950 overflow-hidden">
      {/* Header */}
      <div className="absolute top-8 left-8 z-20">
        <h1 className="text-4xl font-display font-bold text-white tracking-tight">
          Global <span className="text-indigo-500">Pulse</span>
        </h1>
        <p className="text-zinc-400 mt-2 max-w-md">
          Click on a country to discover its most searched personality and trending interests.
        </p>
      </div>

      {/* Trending List */}
      {!selectedCountry && (
        <TrendingList onSelect={(country) => {
          setSelectedCountry(country);
          handleCountrySelect(country);
        }} />
      )}

      {/* Map Container */}
      <div className="w-full h-full flex items-center justify-center relative">
        {mapLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-950 z-10">
            <MapPlaceholder />
          </div>
        )}
        <svg
          ref={svgRef}
          viewBox="0 0 960 500"
          className={cn(
            "w-full max-w-5xl h-auto drop-shadow-2xl transition-opacity duration-1000",
            mapLoading ? "opacity-0" : "opacity-100"
          )}
        />
      </div>

      {/* Instructions Overlay */}
      {!selectedCountry && !mapLoading && (
        <div className="absolute bottom-8 left-8 flex flex-col gap-2 z-10">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium uppercase tracking-widest">
            <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            Live Search Data
          </div>
          <div className="flex gap-4">
            <div className="flex items-center gap-2 text-zinc-400 text-sm">
              <span className="w-5 h-5 flex items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-[10px]">🖱️</span>
              Click to Explore
            </div>
            <div className="flex items-center gap-2 text-zinc-400 text-sm">
              <span className="w-5 h-5 flex items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-[10px]">🔍</span>
              Scroll to Zoom
            </div>
          </div>
        </div>
      )}

      {/* Hover Tooltip */}
      <AnimatePresence>
        {hoveredCountry && !selectedCountry && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-12 px-4 py-2 bg-zinc-900/90 border border-zinc-800 rounded-full backdrop-blur-sm text-sm font-medium text-zinc-200 z-10"
          >
            {hoveredCountry}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Details Panel */}
      <AnimatePresence>
        {selectedCountry && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute right-0 top-0 h-full w-full md:w-[450px] bg-zinc-900 border-l border-zinc-800 z-30 shadow-2xl overflow-y-auto"
          >
            <div className="p-8">
              <button
                onClick={() => setSelectedCountry(null)}
                className="absolute top-6 right-6 p-2 hover:bg-zinc-800 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-zinc-400" />
              </button>

              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-indigo-500" />
                  <h2 className="text-2xl font-display font-bold text-white">{selectedCountry}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => selectedCountry && handleCountrySelect(selectedCountry)}
                    disabled={loading}
                    className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-xs font-medium text-zinc-300 transition-colors"
                    title="Refresh Data"
                  >
                    <RotateCcw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
                    Refresh
                  </button>
                  {data && !loading && (
                    <button
                      onClick={handleExportCSV}
                      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-medium text-white transition-colors"
                      title="Export to CSV"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                  <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                  <p className="text-zinc-400 animate-pulse">Analyzing search trends...</p>
                </div>
              ) : error ? (
                <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-red-400 text-sm">
                  {error}
                </div>
              ) : data ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  {/* Personality Image & Basic Info */}
                  <div className="relative rounded-2xl overflow-hidden aspect-[4/3] group">
                    <img
                      src={data.imageUrl}
                      alt={data.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <span className="px-2 py-1 bg-indigo-600 text-[10px] font-bold uppercase tracking-wider rounded text-white mb-2 inline-block">
                        {data.category}
                      </span>
                      <h3 className="text-3xl font-display font-bold text-white leading-tight">
                        {data.name}
                      </h3>
                    </div>
                  </div>

                  {/* Search Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700/50">
                      <p className="text-zinc-500 text-xs uppercase font-bold tracking-widest mb-1">Search Interest</p>
                      <div className="flex items-end gap-2">
                        <span className="text-3xl font-display font-bold text-indigo-400">{data.searchPercentage}%</span>
                        <div className="w-full h-2 bg-zinc-700 rounded-full mb-2 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${data.searchPercentage}%` }}
                            transition={{ duration: 1, delay: 0.5 }}
                            className="h-full bg-indigo-500"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700/50 flex flex-col justify-center">
                      <p className="text-zinc-500 text-xs uppercase font-bold tracking-widest mb-1">Status</p>
                      <p className="text-lg font-semibold text-zinc-200">Trending Now</p>
                    </div>
                  </div>

                  {/* Category Section */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-zinc-400">
                      <User className="w-4 h-4" />
                      <h4 className="text-sm font-bold uppercase tracking-wider">Category</h4>
                    </div>
                    <div className="px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl inline-block">
                      <span className="text-indigo-400 font-semibold">{data.category}</span>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-zinc-400">
                      <Info className="w-4 h-4" />
                      <h4 className="text-sm font-bold uppercase tracking-wider">About</h4>
                    </div>
                    <div className="text-zinc-300 leading-relaxed text-lg relative">
                      <motion.div
                        animate={{ height: isExpanded ? 'auto' : '100px' }}
                        className="overflow-hidden relative"
                      >
                        <Markdown>{data.description}</Markdown>
                        {!isExpanded && data.description.length > 200 && (
                          <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-zinc-900 to-transparent pointer-events-none" />
                        )}
                      </motion.div>
                      
                      {data.description.length > 200 && (
                        <button
                          onClick={() => setIsExpanded(!isExpanded)}
                          className="mt-2 flex items-center gap-1 text-indigo-400 hover:text-indigo-300 text-sm font-semibold transition-colors"
                        >
                          {isExpanded ? (
                            <>Show Less <ChevronUp className="w-4 h-4" /></>
                          ) : (
                            <>Learn More <ChevronDown className="w-4 h-4" /></>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sources */}
                  {data.sources.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-zinc-800">
                      <h4 className="text-sm font-bold text-zinc-500 uppercase tracking-wider">Verified Sources</h4>
                      <div className="flex flex-wrap gap-2">
                        {data.sources.map((source, idx) => (
                          <a
                            key={idx}
                            href={source.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-full text-xs text-zinc-300 transition-colors"
                          >
                            <span className="truncate max-w-[150px]">{source.title}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WorldMap;

import React, { useState, useMemo } from 'react';
import { useGetTelegramEmojiPack } from '@workspace/api-client-react';
import { StickerPlayer } from '../components/StickerPlayer';
import { Ban, CheckCircle2, PackageSearch, RefreshCw, XCircle, Settings2, Ghost } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function Gallery() {
  const { data: pack, isLoading, isError, refetch, isFetching } = useGetTelegramEmojiPack();
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  
  // Toggle an item's excluded status
  const toggleExclusion = (fileUniqueId: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(fileUniqueId)) {
        next.delete(fileUniqueId);
      } else {
        next.add(fileUniqueId);
      }
      return next;
    });
  };

  const activeCount = useMemo(() => {
    if (!pack) return 0;
    return pack.stickers.length - excludedIds.size;
  }, [pack, excludedIds]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 space-y-6">
        <div className="relative">
          <div className="absolute inset-0 rounded-full blur-xl bg-primary/20 animate-pulse"></div>
          <PackageSearch className="w-16 h-16 text-primary relative z-10 animate-bounce" />
        </div>
        <div className="space-y-2 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Loading inspection room</h2>
          <p className="text-muted-foreground">Retrieving vector assets from source pack...</p>
        </div>
      </div>
    );
  }

  if (isError || !pack) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 space-y-6">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
          <XCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Asset retrieval failed</h2>
          <p className="text-muted-foreground max-w-sm">
            Could not load the requested Telegram emoji pack. Verify your source pack configuration.
          </p>
        </div>
        <Button onClick={() => refetch()} variant="outline" className="gap-2">
          <RefreshCw className="w-4 h-4" /> Try Again
        </Button>
      </div>
    );
  }

  const isComplete = excludedIds.size > 0 && activeCount > 0;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <Ghost className="w-5 h-5 text-primary" />
            </div>
            <div className="flex flex-col truncate">
              <h1 className="text-base font-semibold leading-tight truncate">
                {pack.title}
              </h1>
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                <span className="truncate">{pack.name}</span>
                <span className="w-1 h-1 rounded-full bg-border shrink-0" />
                <span className="shrink-0">{pack.stickerType}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-4 text-sm font-medium mr-2">
              <div className="flex flex-col items-end">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">Total</span>
                <span className="font-mono">{pack.count}</span>
              </div>
              <div className="w-px h-8 bg-border"></div>
              <div className="flex flex-col items-end">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">Active</span>
                <span className="font-mono text-primary">{activeCount}</span>
              </div>
              <div className="w-px h-8 bg-border"></div>
              <div className="flex flex-col items-end">
                <span className="text-muted-foreground text-xs uppercase tracking-wider">Excluded</span>
                <span className="font-mono text-destructive">{excludedIds.size}</span>
              </div>
            </div>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => refetch()} 
              disabled={isFetching}
              className="w-9 h-9 p-0"
              title="Refresh pack"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            </Button>
            <Button size="sm" className="gap-2 shrink-0 shadow-lg shadow-primary/20">
              <Settings2 className="w-4 h-4" />
              <span className="hidden sm:inline">Export Config</span>
            </Button>
          </div>
        </div>
        
        {/* Progress bar visualizer */}
        {excludedIds.size > 0 && (
          <div className="w-full h-1 bg-border/50">
            <div 
              className="h-full bg-destructive transition-all duration-500 ease-out"
              style={{ width: `${(excludedIds.size / pack.count) * 100}%` }}
            />
          </div>
        )}
      </header>

      {/* Main Gallery Workspace */}
      <main className="flex-1 container mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-medium">Review & Select</h2>
          {isComplete && (
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 gap-1.5 px-3 py-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Review Active
            </Badge>
          )}
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4 pb-20">
          {pack.stickers.map((sticker) => {
            const isExcluded = excludedIds.has(sticker.fileUniqueId);
            
            return (
              <button
                key={sticker.fileUniqueId}
                onClick={() => toggleExclusion(sticker.fileUniqueId)}
                className={`
                  group relative flex flex-col items-center p-3 rounded-2xl border text-left transition-all duration-300
                  ${isExcluded 
                    ? 'bg-destructive/5 border-destructive/30 grayscale-[0.8] opacity-70 hover:opacity-100 hover:grayscale-0' 
                    : 'bg-card border-card-border hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1'
                  }
                `}
                data-testid={`sticker-${sticker.fileUniqueId}`}
              >
                {/* Exclusion overlay / badge */}
                {isExcluded && (
                  <div className="absolute inset-0 bg-destructive/10 rounded-2xl flex items-center justify-center z-10 pointer-events-none">
                    <div className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 shadow-lg shadow-destructive/20">
                      <Ban className="w-3.5 h-3.5" />
                    </div>
                  </div>
                )}
                
                {/* Main Sticker Artwork */}
                <div className="w-full aspect-square relative mb-3 flex items-center justify-center p-2">
                  <StickerPlayer 
                    base64Data={sticker.data} 
                    className="w-full h-full drop-shadow-md" 
                    isPaused={isExcluded} 
                  />
                </div>
                
                {/* Meta Information */}
                <div className="w-full flex items-center justify-between mt-auto">
                  <Badge variant="outline" className="bg-background/50 font-mono text-[10px] px-1.5 py-0 border-border/50 text-muted-foreground group-hover:text-foreground transition-colors">
                    #{sticker.index.toString().padStart(3, '0')}
                  </Badge>
                  <div className="text-xl leading-none font-sans" title={`Emoji mapping: ${sticker.emoji}`}>
                    {sticker.emoji}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        
        {pack.stickers.length === 0 && (
          <div className="w-full py-20 flex flex-col items-center justify-center border-2 border-dashed border-border rounded-2xl text-muted-foreground">
            <Ghost className="w-12 h-12 mb-4 opacity-20" />
            <p>No animated stickers found in this pack.</p>
          </div>
        )}
      </main>
    </div>
  );
}

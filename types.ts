export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
}

export interface MapViewState {
  center: [number, number];
  zoom: number;
  markers: MapMarker[];
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeAnswerSources?: {
        reviewSnippets?: {
            url: string;
            authorName: string;
        }[]
    }[]
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  groundingChunks?: GroundingChunk[];
  isThinking?: boolean;
}

export interface ToolResponse {
    updatedMapState?: Partial<MapViewState>;
    text?: string;
}
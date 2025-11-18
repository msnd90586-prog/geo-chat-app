import React, { useState, useEffect } from 'react';
import { ChatInterface } from './components/ChatInterface';
import { Map } from './components/Map';
import { geminiService } from './services/geminiService';
import { ChatMessage, MapViewState } from './types';
import { PanelLeftOpen, PanelLeftClose, AlertCircle } from 'lucide-react';

// Default to San Francisco if no location
const DEFAULT_CENTER: [number, number] = [37.7749, -122.4194];

const App: React.FC = () => {
  const [chatOpen, setChatOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  // Map State
  const [mapViewState, setMapViewState] = useState<MapViewState>({
    center: DEFAULT_CENTER,
    zoom: 13,
    markers: []
  });

  // Initialize Location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          setMapViewState(prev => ({
            ...prev,
            center: [latitude, longitude],
            zoom: 14
          }));
        },
        (err) => {
            console.warn("Geolocation access denied or failed", err);
            // Fallback is already set
        }
      );
    }
  }, []);

  const handleSendMessage = async (text: string) => {
    // Add User Message
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: text,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setError(null);

    try {
      // Call Gemini
      const response = await geminiService.sendMessage(
        text, 
        userLocation || { lat: mapViewState.center[0], lng: mapViewState.center[1] },
        (newState) => {
            // Handle map updates from the model (Function Calling)
            setMapViewState(prev => ({
                ...prev,
                ...newState,
                // Append markers instead of replace? Or replace? 
                // Usually replace for a new query is better to avoid clutter.
                markers: newState.markers || prev.markers
            }));
            
            // On mobile, if map updates, maybe close chat partly or show toast?
            // For now, we just update.
        }
      );
      
      setMessages(prev => [...prev, response]);
    } catch (e) {
      setError("Failed to connect to Gemini. Please check your connection.");
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-100 flex">
      
      {/* Map Container (Full Screen Background) */}
      <div className="absolute inset-0 z-0">
        <Map viewState={mapViewState} />
      </div>

      {/* Error Toast */}
      {error && (
        <div className="absolute top-4 right-4 z-50 bg-red-500 text-white px-4 py-2 rounded shadow-lg flex items-center gap-2 animate-fade-in">
            <AlertCircle size={16} />
            <span className="text-sm">{error}</span>
            <button onClick={() => setError(null)} className="ml-2 font-bold">&times;</button>
        </div>
      )}

      {/* Chat Sidebar / Floating Panel */}
      <div 
        className={`
            absolute z-10 flex flex-col transition-all duration-300 ease-in-out shadow-2xl
            ${chatOpen ? 'translate-x-0' : '-translate-x-full md:-translate-x-[calc(100%-4rem)]'}
            md:relative md:translate-x-0
            ${chatOpen ? 'w-full md:w-[400px]' : 'w-0 md:w-0'} 
            h-full md:h-[95%] md:my-auto md:ml-4 rounded-xl overflow-hidden
        `}
      >
        {chatOpen && (
            <ChatInterface 
                messages={messages} 
                onSendMessage={handleSendMessage} 
                isLoading={isLoading} 
            />
        )}
      </div>

      {/* Mobile/Tablet Toggle Button */}
      <button
        onClick={() => setChatOpen(!chatOpen)}
        className={`
            absolute bottom-6 left-6 z-20 p-3 rounded-full shadow-lg transition-colors md:hidden
            ${chatOpen ? 'bg-slate-800 text-white' : 'bg-blue-600 text-white'}
        `}
      >
        {chatOpen ? <PanelLeftClose size={24} /> : <PanelLeftOpen size={24} />}
      </button>

      {/* Desktop Toggle hint (optional) - we just keep it open on desktop usually, 
          but if we wanted a drawer effect we could add a toggle on the side of the chat.
          For this design, the chat is a floating card on desktop left. 
      */}

    </div>
  );
};

export default App;

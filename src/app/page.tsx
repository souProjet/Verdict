import DecisionOrb from "@/components/DecisionOrb";

export default function Home() {
  return (
    <div className="fixed inset-0 bg-[#0a0a0f] overflow-hidden">
      {/* Ambient background */}
      <div className="absolute inset-0" aria-hidden="true">
        {/* Gradient orbs in background */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#8b5cf6]/10 rounded-full blur-[100px] animate-morph" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-[#8b5cf6]/5 rounded-full blur-[80px] animate-morph delay-500" />
        
        {/* Grid pattern */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px'
          }}
        />
      </div>

      {/* Main content */}
      <main id="main-content" className="relative z-10 flex flex-col h-full" role="main">
        <DecisionOrb />
      </main>
    </div>
  );
}

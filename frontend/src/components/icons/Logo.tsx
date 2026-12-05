export const Logo = ({ className = '', style = {} }: { className?: string, style?: React.CSSProperties }) => (
  <img 
    src="/logo_sim.png" 
    alt="NodeSim Logo" 
    width={865}
    height={288}
    className={className}  
    style={{ 
      objectFit: 'contain', 
      ...style 
    }} 
  />
);

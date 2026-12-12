import { useCardTilt } from '../../hooks/useCardTilt';
import './../sections/VoidMatrix.css';

export default function VoidCard({ 
    id,
    title, 
    subtitle, 
    footerTitle,
    footerDesc,
    isVisible = true,
    children 
}) {
    const { wrapperRef, cardRef, isActive } = useCardTilt();

    return (
        <div 
            className={`card-wrapper ${isActive ? 'is-active' : ''}`} 
            ref={wrapperRef}
            id={id}
            style={{ 
                opacity: isVisible ? 1 : 0, 
                transform: isVisible ? 'translateY(0)' : 'translateY(20px)',
                transition: 'opacity 0.6s ease-out, transform 0.6s ease-out'
            }}
        >
            <div className="glass-card" ref={cardRef}>
                {/* Foil sheen, only shown by the phone card handling (?cards=holo) while the card moves */}
                <div className="card-foil" aria-hidden="true" />
                {/* Content Header */}
                <div className="card-header">
                    <h1 className="card-title dot-matrix">{title}</h1>
                    <p className="card-subtitle">{subtitle}</p>
                </div>

                {/* Main Visual/SVG Payload */}
                {children}

                <div className="card-footer">
                    <h3 className="footer-title">{footerTitle}</h3>
                    <p className="footer-desc">{footerDesc}</p>
                </div>
            </div>
        </div>
    );
}

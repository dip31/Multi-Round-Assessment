/**
 * NIPUNIQ Logo Component
 * Displays the NIPUNIQ brand logo with consistent styling
 */

export default function Logo({ size = 'md', showText = true, className = '' }) {
    const sizes = {
        xs: { container: 'w-8 h-8', text: 'text-xs' },
        sm: { container: 'w-10 h-10', text: 'text-base' },
        md: { container: 'w-12 h-12', text: 'text-lg' },
        lg: { container: 'w-16 h-16', text: 'text-xl' },
        xl: { container: 'w-20 h-20', text: 'text-2xl' },
    };

    const sizeClass = sizes[size] || sizes.md;

    return (
        <div className={`flex items-center gap-3 ${className}`}>
            <div className={`${sizeClass.container} flex-shrink-0`}>
                <img 
                    src="/nipuniq-logo.svg" 
                    alt="NIPUNIQ Logo" 
                    className="w-full h-full object-contain"
                />
            </div>
            {showText && (
                <span className={`${sizeClass.text} font-bold tracking-tight text-slate-900 whitespace-nowrap`}>
                    NIPUNIQ
                </span>
            )}
        </div>
    );
}

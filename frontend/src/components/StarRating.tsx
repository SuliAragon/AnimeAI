import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
    rating: number | null;
    onRate?: (rating: number) => void;
    readonly?: boolean;
    size?: number;
}

export const StarRating: React.FC<StarRatingProps> = ({
    rating,
    onRate,
    readonly = false,
    size = 16
}) => {
    const currentRating = rating || 0;

    return (
        <div className="flex items-center gap-0.5" onPointerDown={(e) => e.stopPropagation()}>
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    disabled={readonly}
                    onClick={() => !readonly && onRate?.(star)}
                    className={`focus:outline-none transition-transform ${!readonly ? 'hover:scale-110 cursor-pointer' : 'cursor-default'}`}
                >
                    <Star
                        size={size}
                        className={`${star <= currentRating
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'fill-gray-200 text-gray-200'
                            }`}
                    />
                </button>
            ))}
        </div>
    );
};

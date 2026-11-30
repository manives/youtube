import React, { useState, useEffect } from 'react';

export default function ReleaseCountdown({ releaseDateIso, className = "" }) {
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        if (!releaseDateIso) {
            setTimeLeft('');
            return;
        }

        const targetDate = new Date(releaseDateIso).getTime();

        const calculateTimeLeft = () => {
            const now = new Date().getTime();
            const difference = targetDate - now;

            if (difference <= 0) {
                return 'Disponível';
            }

            const days = Math.floor(difference / (1000 * 60 * 60 * 24));
            const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));

            let timeString = '';
            if (days > 0) timeString += `${days}d `;
            if (hours > 0 || days > 0) timeString += `${hours}h `;
            timeString += `${minutes}min`;

            return timeString;
        };

        setTimeLeft(calculateTimeLeft());

        const timer = setInterval(() => {
            setTimeLeft(calculateTimeLeft());
        }, 60000); // Update every minute

        return () => clearInterval(timer);
    }, [releaseDateIso]);

    if (!releaseDateIso) {
        return null;
    }

    if (timeLeft === 'Disponível') {
        return <span className={`text-emerald-500 font-bold ${className}`}>{timeLeft}</span>;
    }

    return (
        <span className={`text-amber-500 font-bold ${className}`}>
            {timeLeft}
        </span>
    );
}

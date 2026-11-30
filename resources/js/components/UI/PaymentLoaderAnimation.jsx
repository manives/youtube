import React from 'react';

export default function PaymentLoaderAnimation({ isVisible }) {
    if (!isVisible) return null;

    return (
        <>
            <style>{`
                @keyframes dotAppear {
                    0%, 100% { opacity: 0.2; transform: scale(0.6); }
                    30%, 70% { opacity: 1; transform: scale(1); }
                }
                .animate-dot-small { animation: dotAppear 2.4s infinite; animation-delay: 0s; }
                .animate-dot-medium-small { animation: dotAppear 2.4s infinite; animation-delay: 0.3s; }
                .animate-dot-medium-large { animation: dotAppear 2.4s infinite; animation-delay: 0.6s; }
                .animate-dot-large { animation: dotAppear 2.4s infinite; animation-delay: 0.9s; }
            `}</style>
            <div 
                className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-slate-900/40 backdrop-blur-md transition-all duration-300 ease-out"
            >
                <div className="flex flex-col items-center p-10 bg-slate-900/60 backdrop-blur-xl rounded-[40px] border border-white/10 shadow-2xl scale-in duration-300">
                    <div className="relative w-16 h-16 mb-6 flex items-center justify-center">
                        {/* Track ring */}
                        <div className="absolute inset-0 rounded-full border-4 border-slate-700/40"></div>
                        {/* Spinning gradient ring */}
                        <div className="absolute inset-0 rounded-full border-4 border-t-[#B09CD7] border-r-[#B09CD7] border-b-[#9F6EFF] border-l-white animate-spin"></div>
                        {/* Inner core - Animated Platform Logo */}
                        <div className="w-11 h-11 rounded-full overflow-hidden shadow-lg border-2 border-[#2A1454] bg-[#2A1454] flex items-center justify-center">
                            <svg viewBox="0 0 458 458" className="w-full h-full">
                                <circle cx="228.673" cy="228.673" r="228.673" fill="#2A1454"/>
                                <circle cx="62.7225" cy="251.35" r="39.327" fill="white" className="animate-dot-large" style={{ transformOrigin: '62px 251px' }} />
                                <circle cx="107.113" cy="320.803" r="24.2197" fill="white" className="animate-dot-medium-large" style={{ transformOrigin: '107px 320px' }} />
                                <circle cx="173.356" cy="345.023" r="16.0874" fill="white" className="animate-dot-medium-small" style={{ transformOrigin: '173px 345px' }} />
                                <circle cx="231.8" cy="333.203" r="11.8204" fill="white" className="animate-dot-small" style={{ transformOrigin: '231px 333px' }} />
                                <path d="M162.545 279.993C148.932 279.993 138.832 276.773 132.245 270.332C125.804 263.891 122.584 254.011 122.584 240.69V195.02H116.875C106.921 195.02 101.944 190.555 101.944 181.626C101.944 172.843 106.921 168.452 116.875 168.452H122.584V144.738C122.584 139.908 124.047 135.955 126.975 132.881C130.049 129.808 134.001 128.271 138.832 128.271C143.516 128.271 147.249 129.734 150.03 132.662C152.811 135.443 154.202 139.322 154.202 144.299V155.058C154.202 160.474 153.323 164.939 151.567 168.452H172.426C182.38 168.452 187.357 172.843 187.357 181.626C187.357 190.555 182.38 195.02 172.426 195.02H154.202V241.349C154.202 245.74 154.714 248.887 155.739 250.79C156.763 252.547 158.447 253.425 160.789 253.425C163.863 253.425 166.132 253.205 167.595 252.766C169.206 252.181 171.182 251.888 173.524 251.888C177.476 251.888 180.623 252.62 182.965 254.084C185.307 255.401 186.478 258.182 186.478 262.427C186.478 268.429 184.575 272.893 180.77 275.821C176.964 278.602 170.889 279.993 162.545 279.993ZM252.275 279.993C236.613 279.993 224.244 275.528 215.168 266.599C206.093 257.67 201.555 243.252 201.555 223.344C201.555 203.29 206.093 188.872 215.168 180.089C224.244 171.16 236.613 166.695 252.275 166.695C267.938 166.695 280.307 171.16 289.383 180.089C298.458 188.872 302.996 203.29 302.996 223.344C302.996 243.252 298.458 257.67 289.383 266.599C280.307 275.528 267.938 279.993 252.275 279.993ZM252.275 253.645C256.374 253.645 259.814 252.839 262.595 251.229C265.376 249.473 267.499 246.399 268.963 242.007C270.573 237.616 271.378 231.395 271.378 223.344C271.378 215.293 270.573 209.072 268.963 204.681C267.499 200.289 265.376 197.288 262.595 195.678C259.814 193.922 256.374 193.043 252.275 193.043C248.323 193.043 244.883 193.922 241.956 195.678C239.174 197.288 236.979 200.289 235.369 204.681C233.905 209.072 233.173 215.293 233.173 223.344C233.173 231.395 233.905 237.616 235.369 242.007C236.979 246.399 239.174 249.473 241.956 251.229C244.883 252.839 248.323 253.645 252.275 253.645ZM339.944 328.737C329.258 328.737 323.915 323.028 323.915 311.611V225.101C323.915 205.193 328.306 190.335 337.089 180.528C345.872 170.721 358.168 165.817 373.977 165.817C390.079 165.817 402.74 170.94 411.962 181.187C421.331 191.433 426.015 206.437 426.015 226.198C426.015 239.373 424.112 249.912 420.306 257.816C416.5 265.575 411.23 271.21 404.497 274.723C397.763 278.236 390.005 279.993 381.223 279.993C373.611 279.993 367.317 278.895 362.34 276.699C357.509 274.504 353.703 271.137 350.922 266.599C351.947 269.527 352.679 272.381 353.118 275.162C353.703 277.944 354.069 281.164 354.216 284.823C354.508 288.483 354.655 293.167 354.655 298.876V311.611C354.655 323.028 349.751 328.737 339.944 328.737ZM375.514 254.303C381.662 254.303 386.419 252.181 389.786 247.936C393.299 243.544 395.055 235.347 395.055 223.344C395.055 211.341 393.299 203.217 389.786 198.972C386.419 194.58 381.662 192.385 375.514 192.385C369.366 192.385 364.535 194.58 361.022 198.972C357.655 203.217 355.972 211.341 355.972 223.344C355.972 235.347 357.655 243.544 361.022 247.936C364.535 252.181 369.366 254.303 375.514 254.303Z" fill="white"/>
                                </svg>
                        </div>
                    </div>
                    <span className="text-white font-black text-sm uppercase tracking-[0.25em]">Aguarde...</span>
                </div>
            </div>
        </>
    );
}

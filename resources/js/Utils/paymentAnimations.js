export const customLoaderHtml = (text) => {
    const origin = window.location.origin;
    return `
<style>
.payment-anim-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 10px;
}
.payment-anim-container {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 30px auto 20px;
    width: 100%;
    max-width: 280px;
    position: relative;
}
.icon-wrap-group {
    position: relative;
    width: 50px;
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;
}
.icon-wrap-loader {
    position: relative;
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background-color: #fff;
    border: 1px solid #e2e8f0;
    z-index: 2;
    flex-shrink: 0;
    background-position: center;
    background-repeat: no-repeat;
}
.icon-wrap-loader {
    overflow: hidden;
    padding: 0;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
}
.icon-wrap-loader img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    position: relative;
    z-index: 10;
    display: block;
}
.icon-wrap-loader.icon-contain img {
    object-fit: contain;
}
.platform-wave {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background-color: #C3FFBE;
    z-index: 1;
    animation: platform-wave-anim 2s infinite;
    opacity: 0;
}
.wave1 { animation-delay: 0s; }
.wave2 { animation-delay: 1.0s; }
.wave3 { display: none; }

@keyframes platform-wave-anim {
    0% { transform: scale(0.8); opacity: 0.6; }
    100% { transform: scale(2.5); opacity: 0; }
}
.net-line {
    position: absolute;
    top: 50%;
    left: 50px;
    right: 50px;
    height: 1px;
    background-color: #C3FFBE;
    transform: translateY(-50%);
    z-index: 1;
}
.net-dots {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-evenly;
    position: relative;
    z-index: 2;
    padding: 0 10px;
}
.net-dot {
    width: 7.46px;
    height: 7.46px;
    background-color: #CAEBC7;
    border-radius: 50%;
    position: relative;
}
.net-dot::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    border: 0px solid transparent;
    animation: dot-pulse-loader 1s infinite;
}
.net-dot:nth-child(1)::after { animation-delay: 0.18s; }
.net-dot:nth-child(2)::after { animation-delay: 0.36s; }
.net-dot:nth-child(3)::after { animation-delay: 0.54s; }
.net-dot:nth-child(4)::after { animation-delay: 0.72s; }
.net-dot:nth-child(5)::after { animation-delay: 0.90s; }
.net-dot:nth-child(6)::after { animation-delay: 1.08s; }
.net-dot:nth-child(7)::after { animation-delay: 1.26s; }
.net-dot:nth-child(8)::after { animation-delay: 1.44s; }
.net-dot:nth-child(9)::after { animation-delay: 1.62s; }
.net-dot:nth-child(10)::after { animation-delay: 1.80s; }
.net-dot:nth-child(11)::after { animation-delay: 1.98s; }

.pagbank-receive-loader {
    position: absolute;
    inset: -3px;
    border-radius: 50%;
    border: 3px solid transparent;
    animation: pagbank-pulse-loader 1s infinite;
    animation-delay: 0.16s;
    z-index: 1;
}

@keyframes dot-pulse-loader {
    0%, 36%, 100% { box-shadow: 0 0 0 0 transparent; }
    18% { box-shadow: 0 0 0 3px #C3FFBE; }
}

@keyframes pagbank-pulse-loader {
    0%, 50%, 100% { border-color: transparent; transform: scale(1); }
    25% { border-color: #C3FFBE; transform: scale(1.1); }
}
</style>
<div class="payment-anim-wrap">
    <p style="margin-top:5px;color:#64748b;font-size:14px;">${text}</p>
    <div class="payment-anim-container">
        
        <!-- Platform icon -->
        <div class="icon-wrap-group" style="position:relative;z-index:2;">
            <div class="platform-wave wave1"></div>
            <div class="platform-wave wave2"></div>
            <div class="platform-wave wave3"></div>
            <div class="icon-wrap-loader" style="border:none;background:transparent;box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);">
                <svg viewBox="0 0 458 458" xmlns="http://www.w3.org/2000/svg" style="border-radius:50%;overflow:hidden;width:100%;height:100%;">
                    <circle cx="228.673" cy="228.673" r="228.673" fill="black"/>
                    <circle cx="62.7225" cy="251.35"  r="39.327"  fill="#24A719" class="animate-dot-large"  style="transform-origin:62px 251px;"/>
                    <circle cx="107.113" cy="320.803" r="24.2197" fill="#24A719" class="animate-dot-medium-large" style="transform-origin:107px 320px;"/>
                    <circle cx="173.356" cy="345.023" r="16.0874" fill="#24A719" class="animate-dot-medium-small" style="transform-origin:173px 345px;"/>
                    <circle cx="231.8"   cy="333.203" r="11.8204" fill="#24A719" class="animate-dot-small"  style="transform-origin:231px 333px;"/>
                    <path d="M162.545 279.993C148.932 279.993 138.832 276.773 132.245 270.332C125.804 263.891 122.584 254.011 122.584 240.69V195.02H116.875C106.921 195.02 101.944 190.555 101.944 181.626C101.944 172.843 106.921 168.452 116.875 168.452H122.584V144.738C122.584 139.908 124.047 135.955 126.975 132.881C130.049 129.808 134.001 128.271 138.832 128.271C143.516 128.271 147.249 129.734 150.03 132.662C152.811 135.443 154.202 139.322 154.202 144.299V155.058C154.202 160.474 153.323 164.939 151.567 168.452H172.426C182.38 168.452 187.357 172.843 187.357 181.626C187.357 190.555 182.38 195.02 172.426 195.02H154.202V241.349C154.202 245.74 154.714 248.887 155.739 250.79C156.763 252.547 158.447 253.425 160.789 253.425C163.863 253.425 166.132 253.205 167.595 252.766C169.206 252.181 171.182 251.888 173.524 251.888C177.476 251.888 180.623 252.62 182.965 254.084C185.307 255.401 186.478 258.182 186.478 262.427C186.478 268.429 184.575 272.893 180.77 275.821C176.964 278.602 170.889 279.993 162.545 279.993ZM252.275 279.993C236.613 279.993 224.244 275.528 215.168 266.599C206.093 257.67 201.555 243.252 201.555 223.344C201.555 203.29 206.093 188.872 215.168 180.089C224.244 171.16 236.613 166.695 252.275 166.695C267.938 166.695 280.307 171.16 289.383 180.089C298.458 188.872 302.996 203.29 302.996 223.344C302.996 243.252 298.458 257.67 289.383 266.599C280.307 275.528 267.938 279.993 252.275 279.993ZM252.275 253.645C256.374 253.645 259.814 252.839 262.595 251.229C265.376 249.473 267.499 246.399 268.963 242.007C270.573 237.616 271.378 231.395 271.378 223.344C271.378 215.293 270.573 209.072 268.963 204.681C267.499 200.289 265.376 197.288 262.595 195.678C259.814 193.922 256.374 193.043 252.275 193.043C248.323 193.043 244.883 193.922 241.956 195.678C239.174 197.288 236.979 200.289 235.369 204.681C233.905 209.072 233.173 215.293 233.173 223.344C233.173 231.395 233.905 237.616 235.369 242.007C236.979 246.399 239.174 249.473 241.956 251.229C244.883 252.839 248.323 253.645 252.275 253.645ZM339.944 328.737C329.258 328.737 323.915 323.028 323.915 311.611V225.101C323.915 205.193 328.306 190.335 337.089 180.528C345.872 170.721 358.168 165.817 373.977 165.817C390.079 165.817 402.74 170.94 411.962 181.187C421.331 191.433 426.015 206.437 426.015 226.198C426.015 239.373 424.112 249.912 420.306 257.816C416.5 265.575 411.23 271.21 404.497 274.723C397.763 278.236 390.005 279.993 381.223 279.993C373.611 279.993 367.317 278.895 362.34 276.699C357.509 274.504 353.703 271.137 350.922 266.599C351.947 269.527 352.679 272.381 353.118 275.162C353.703 277.944 354.069 281.164 354.216 284.823C354.508 288.483 354.655 293.167 354.655 298.876V311.611C354.655 323.028 349.751 328.737 339.944 328.737ZM375.514 254.303C381.662 254.303 386.419 252.181 389.786 247.936C393.299 243.544 395.055 235.347 395.055 223.344C395.055 211.341 393.299 203.217 389.786 198.972C386.419 194.58 381.662 192.385 375.514 192.385C369.366 192.385 364.535 194.58 361.022 198.972C357.655 203.217 355.972 211.341 355.972 223.344C355.972 235.347 357.655 243.544 361.022 247.936C364.535 252.181 369.366 254.303 375.514 254.303Z" fill="white"/>
                </svg>
            </div>
        </div>

        <!-- Travel line + sequential dots -->
        <div class="net-line"></div>
        <div class="net-dots">
            <div class="net-dot"></div><div class="net-dot"></div><div class="net-dot"></div>
            <div class="net-dot"></div><div class="net-dot"></div><div class="net-dot"></div>
            <div class="net-dot"></div><div class="net-dot"></div><div class="net-dot"></div>
            <div class="net-dot"></div>
        </div>

        <!-- PagBank icon with arrival pulse -->
        <div class="icon-wrap-group" style="position:relative;z-index:2;">
            <div class="pagbank-receive-loader"></div>
            <div class="icon-wrap-loader icon-contain" style="box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);">
                <img src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTQiIGhlaWdodD0iNTQiIHZpZXdCb3g9IjAgMCA1NCA1NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjYuNzUiIGN5PSIyNi43NSIgcj0iMjYuNzUiIGZpbGw9ImJsYWNrIi8+CjxjaXJjbGUgY3g9IjM4LjU1ODgiIGN5PSIzNC4xODk3IiByPSIxMC41Nzc0IiBmaWxsPSIjRjRFMTNEIi8+CjxwYXRoIGQ9Ik0yMi41OTg2IDE1LjY0MjZDMjguMDkwNyAxNS42NDI3IDMyLjk5ODggMTguMTQwOCAzNi4yNTEgMjIuMDYxNUMzMC42Mzc2IDIzLjI1NTUgMjYuNDI2OCAyOC4yNDE2IDI2LjQyNjggMzQuMjEwOUMyNi40MjY4IDM5LjczMzEgMzAuMDMwNyA0NC40MTI4IDM1LjAxNDYgNDYuMDI4M0MzMS44MTYgNDkuMTY3MSAyNy40MzQxIDUxLjEwNDQgMjIuNTk4NiA1MS4xMDQ1QzEyLjgwNjQgNTEuMTA0NSA0Ljg2NzM4IDQzLjE2NjMgNC44NjcxOSAzMy4zNzRDNC44NjcxOSAyMy41ODE2IDEyLjgwNjIgMTUuNjQyNiAyMi41OTg2IDE1LjY0MjZaIiBmaWxsPSIjQTdEQ0RBIi8+CjxwYXRoIGQ9Ik0yNi4wNDg4IDEuMTQ1NTFDMzguMDI0OCAxLjE0NTUxIDQ3LjczMzQgMTEuMjIzOCA0Ny43MzM0IDIzLjY1NjJDNDcuNzMzNCAyNC4xNjYzIDQ3LjcxNTggMjQuNjcyMyA0Ny42ODM2IDI1LjE3MzhDNDYuMzk4NCAyNC4xMTgxIDQ0Ljg3NjcgMjMuMjI1OSA0My4xNjUgMjIuNTg0QzQxLjUzMDUgMjEuOTcxMSAzOS44NzY2IDIxLjY0MiAzOC4yODMyIDIxLjU3MDNDMzQuNjQzOSAxNi44Mjk1IDI4Ljk5MjUgMTMuNzg1MiAyMi42NDc1IDEzLjc4NTJDMTQuNTM2NCAxMy43ODU0IDcuNTYwOCAxOC43NjE1IDQuNDcwNyAyNS44OTU1QzQuNDAwNjQgMjUuMTU5IDQuMzY0MjYgMjQuNDExOSA0LjM2NDI2IDIzLjY1NjJDNC4zNjQyNiAxMS4yMjQgMTQuMDczMiAxLjE0NTgyIDI2LjA0ODggMS4xNDU1MVoiIGZpbGw9IiNEREU0NjEiLz4KPC9zdmc+Cg==" alt="PagBank" />
            </div>
        </div>

    </div>
</div>
`;
};

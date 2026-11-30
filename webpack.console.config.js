/**
 * Configuração Webpack para remover console.log em produção
 * Use este arquivo se estiver usando webpack para build
 */

const path = require('path');

module.exports = {
    mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    
    entry: {
        app: './resources/js/app.js',
    },
    
    output: {
        path: path.resolve(__dirname, 'public/js'),
        filename: '[name].bundle.js',
    },
    
    optimization: {
        minimize: true,
        minimizer: [
            new (require('terser-webpack-plugin'))({
                terserOptions: {
                    compress: {
                        // Remove console.log em produção
                        drop_console: process.env.NODE_ENV === 'production',
                        drop_debugger: process.env.NODE_ENV === 'production',
                    },
                },
            }),
        ],
    },
    
    module: {
        rules: [
            {
                test: /\.js$/,
                exclude: /node_modules/,
                use: {
                    loader: 'babel-loader',
                    options: {
                        presets: ['@babel/preset-env'],
                        plugins: process.env.NODE_ENV === 'production' ? [
                            // Remove console.log durante o build
                            ['transform-remove-console', { exclude: ['error', 'warn'] }]
                        ] : []
                    }
                }
            }
        ]
    }
}; 
'use strict';
// LaTeX source for every equation box. Elements with data-eq="name" are filled from here.
const EQ={
micro:String.raw`\begin{aligned}
E_1&=E_fV_f+E_mV_m\\
\frac{1}{E_2}&=\frac{V_f}{E_f}+\frac{V_m}{E_m}\\
\nu_{12}&=\nu_fV_f+\nu_mV_m\\
\frac{1}{G_{12}}&=\frac{V_f}{G_f}+\frac{V_m}{G_m}\\
\rho_c&=\rho_fV_f+\rho_mV_m\\
W_f&=\frac{\rho_f}{\rho_c}V_f,\qquad W_m=\frac{\rho_m}{\rho_c}V_m\\[14pt]
&\text{Halpin–Tsai}\\
\frac{E_2}{E_m}&=\frac{1+\xi\eta V_f}{1-\eta V_f},\qquad \eta=\frac{(E_f/E_m)-1}{(E_f/E_m)+\xi}\\
\frac{G_{12}}{G_m}&=\frac{1+\xi\eta V_f}{1-\eta V_f},\qquad \eta=\frac{(G_f/G_m)-1}{(G_f/G_m)+\xi}\\
\xi&=1+40V_f^{10}\quad\text{for }G_{12}\\[5pt]
\alpha_1&=\frac{1}{E_1}(\alpha_fE_fV_f+\alpha_mE_mV_m)\\
\alpha_2&=(1+\nu_f)\alpha_fV_f+(1+\nu_m)\alpha_mV_m\\
&\quad -\alpha_1\nu_{12}\\
V_{\text{void}}&=1-\frac{\rho_{\text{measured}}}{\rho_{\text{theoretical}}}
\end{aligned}`,
tensile:String.raw`\begin{aligned}
(\sigma_1^T)_{\text{ult}}&=(\sigma_f^T)_{\text{ult}}V_f+(\varepsilon_f)_{\text{ult}}E_m(1-V_f)\\
V_{f,\text{minimum}}&=\frac{(\sigma_m^T)_{\text{ult}}-E_m(\varepsilon_f)_{\text{ult}}}{(\sigma_f^T)_{\text{ult}}-E_m(\varepsilon_f)_{\text{ult}}+(\sigma_m^T)_{\text{ult}}}\\
V_{f,\text{critical}}&=\frac{(\sigma_m^T)_{\text{ult}}-E_m(\varepsilon_f)_{\text{ult}}}{(\sigma_f^T)_{\text{ult}}-E_m(\varepsilon_f)_{\text{ult}}}
\end{aligned}`,
lamina:String.raw`\begin{aligned}
c&=\cos\theta,\qquad s=\sin\theta\\
[T]&=\begin{bmatrix}c^2&s^2&2sc\\s^2&c^2&-2sc\\-sc&sc&c^2-s^2\end{bmatrix}\\
\begin{bmatrix}\sigma_1\\\sigma_2\\\tau_{12}\end{bmatrix}&=[T]\begin{bmatrix}\sigma_x\\\sigma_y\\\tau_{xy}\end{bmatrix},\qquad
\begin{bmatrix}\varepsilon_1\\\varepsilon_2\\\gamma_{12}/2\end{bmatrix}=[T]\begin{bmatrix}\varepsilon_x\\\varepsilon_y\\\gamma_{xy}/2\end{bmatrix}\\
S_{11}&=\frac{1}{E_1},\qquad S_{12}=-\frac{\nu_{12}}{E_1},\qquad S_{22}=\frac{1}{E_2},\qquad S_{66}=\frac{1}{G_{12}}\\
Q_{11}&=\frac{E_1}{1-\nu_{21}\nu_{12}},\qquad Q_{22}=\frac{E_2}{1-\nu_{21}\nu_{12}}\\
Q_{12}&=\frac{\nu_{12}E_2}{1-\nu_{21}\nu_{12}},\qquad Q_{66}=G_{12}\\
[\bar Q]&=[T]^{-1}[Q][R][T][R]^{-1},\qquad [R]=\begin{bmatrix}1&0&0\\0&1&0\\0&0&2\end{bmatrix}\\
[\bar S]&=[\bar Q]^{-1}
\end{aligned}`,
failure:String.raw`\begin{aligned}
&\text{Maximum stress}\\
&-(\sigma_1^C)_{\text{ult}}<\sigma_1<(\sigma_1^T)_{\text{ult}}\\
&-(\sigma_2^C)_{\text{ult}}<\sigma_2<(\sigma_2^T)_{\text{ult}}\\
&-(\tau_{12})_{\text{ult}}<\tau_{12}<(\tau_{12})_{\text{ult}}\\[5pt]
&\text{Maximum strain}\\
&-(\varepsilon_1^C)_{\text{ult}}<\varepsilon_1<(\varepsilon_1^T)_{\text{ult}}\\
&-(\varepsilon_2^C)_{\text{ult}}<\varepsilon_2<(\varepsilon_2^T)_{\text{ult}}\\
&-(\gamma_{12})_{\text{ult}}<\gamma_{12}<(\gamma_{12})_{\text{ult}}\\[5pt]
&\text{Tsai–Hill}\\
&\left[\frac{\sigma_1}{(\sigma_1^T)_{\text{ult}}}\right]^2-\left[\frac{\sigma_1\sigma_2}{(\sigma_1^T)^2_{\text{ult}}}\right]+\left[\frac{\sigma_2}{(\sigma_2^T)_{\text{ult}}}\right]^2+\left[\frac{\tau_{12}}{(\tau_{12})_{\text{ult}}}\right]^2<1\\[16pt]
&\text{Modified Tsai–Hill}\\
&\left[\frac{\sigma_1}{X_1}\right]^2-\left[\left(\frac{\sigma_1}{X_2}\right)\left(\frac{\sigma_2}{X_2}\right)\right]+\left[\frac{\sigma_2}{Y}\right]^2+\left[\frac{\tau_{12}}{S}\right]^2<1\\
&X_1=(\sigma_1^T)_{\text{ult}}\text{ if }\sigma_1>0,\quad(\sigma_1^C)_{\text{ult}}\text{ if }\sigma_1<0\\
&X_2=(\sigma_1^T)_{\text{ult}}\text{ if }\sigma_2>0,\quad(\sigma_1^C)_{\text{ult}}\text{ if }\sigma_2<0\\
&Y=(\sigma_2^T)_{\text{ult}}\text{ if }\sigma_2>0,\quad(\sigma_2^C)_{\text{ult}}\text{ if }\sigma_2<0\\
&S=(\tau_{12})_{\text{ult}}\\[5pt]
&\text{Tsai–Wu}\\
&H_1\sigma_1+H_2\sigma_2+H_6\tau_{12}+H_{11}\sigma_1^2\\
&\quad +H_{22}\sigma_2^2+H_{66}\tau_{12}^2+2H_{12}\sigma_1\sigma_2<1\\[4pt]
&H_1=\frac{1}{(\sigma_1^T)_{\text{ult}}}-\frac{1}{(\sigma_1^C)_{\text{ult}}},\quad H_2=\frac{1}{(\sigma_2^T)_{\text{ult}}}-\frac{1}{(\sigma_2^C)_{\text{ult}}},\quad H_6=0\\
&H_{11}=\frac{1}{(\sigma_1^T)_{\text{ult}}(\sigma_1^C)_{\text{ult}}},\quad H_{22}=\frac{1}{(\sigma_2^T)_{\text{ult}}(\sigma_2^C)_{\text{ult}}}\\
&H_{66}=\frac{1}{(\tau_{12})^2_{\text{ult}}}
\end{aligned}`,
clt:String.raw`\begin{aligned}
A_{ij}&=\sum_k\bar Q_{ij}\,(z_k-z_{k-1})\\
B_{ij}&=\frac12\sum_k\bar Q_{ij}\,(z_k^2-z_{k-1}^2)\\
D_{ij}&=\frac13\sum_k\bar Q_{ij}\,(z_k^3-z_{k-1}^3)\\
\{N^E\}&=\{N\}+\{N^T\}+\{N^M\}\\
\{M^E\}&=\{M\}+\{M^T\}+\{M^M\}\\
\begin{Bmatrix}N^E\\M^E\end{Bmatrix}&=\begin{bmatrix}A&B\\B&D\end{bmatrix}\begin{Bmatrix}\varepsilon^0\\\kappa\end{Bmatrix}\\
\{\varepsilon\}_k&=\{\varepsilon^0\}+z\{\kappa\}\\
\{\sigma\}_k&=[\bar Q]_k\left(\{\varepsilon^0\}+z\{\kappa\}-\{\alpha\}_k\Delta T-\{\beta\}_k\Delta C\right)
\end{aligned}`
};

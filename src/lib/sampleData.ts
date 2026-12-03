export const SAMPLE_RUBRIC = `Lab Report 3: Digital Filter Design using MATLAB
Total Marks: 40

Marking Criteria:
1. Abstract & Introduction (8 marks) - The report opens with a concise abstract summarising objectives, methodology, and key results, followed by an introduction outlining filter design theory (FIR/IIR) and the problem statement.

2. Methodology & Design Process (10 marks) - Clear description of the filter specifications (cutoff frequency, order, window choice), MATLAB code snippets used, and justification of design decisions.

3. Results & Analysis (12 marks) - Magnitude/phase response plots included and correctly labelled, comparison of designed filter vs ideal response, quantitative discussion of passband ripple and stopband attenuation.

4. Conclusion & References (4 marks) - Conclusion restates findings and limitations; IEEE-style references cited correctly.

5. Formatting & Presentation (6 marks) - Consistent headings, numbered figures/tables, page numbers, and a title page with student name and matric number.`;

export const SAMPLE_DRAFT = `Design of a Low-Pass FIR Filter for Biomedical Signal Denoising

Student: Ahmad bin Ismail
Matric Number: A185432
Email: ahmad.ismail@student.university.edu.my
Phone: 012-345 6789

1. Introduction
Digital filters play a central role in biomedical signal processing. In this report, an FIR low-pass filter is designed in MATLAB to remove high-frequency noise from an ECG signal. The filter specification requires a cutoff frequency of 50 Hz at a sampling rate of 500 Hz.

2. Methodology
The filter was designed using the windowing method with a Hamming window of order 64. The MATLAB command fir1(64, 0.2, hamming(65)) was used, where 0.2 is the normalised cutoff frequency. A Hamming window was selected to balance passband ripple against stopband attenuation. The code snippet below shows the design step:

  b = fir1(64, 0.2, hamming(65));
  freqz(b, 1, 512, 500);

3. Results
The magnitude response of the designed filter is shown in Figure 1. The filter achieves approximately 50 dB of stopband attenuation. The phase response in Figure 2 is linear in the passband, confirming the linear-phase property of FIR filters. The filtered ECG signal exhibits noticeably less noise than the raw signal.

4. Conclusion
A 64th-order FIR low-pass filter was successfully designed and applied to ECG data. One limitation is that the windowing method does not allow independent control of transition width and ripple.

References
[1] A. V. Oppenheim and R. W. Schafer, Discrete-Time Signal Processing, 3rd ed. Upper Saddle River, NJ: Prentice Hall, 2010.
[2] J. G. Proakis and D. G. Manolakis, Digital Signal Processing, 4th ed. Pearson, 2007.`;

// Fenshot tile classifier: NCHW 3x3 convolutions, ReLU, 2x2 max pooling, dense layers.
static float weights[321485],input[1024],scratch[32*32*32],first[32*16*16],second[64*8*8],third[64*4*4],hidden[256],scores[13];
float* weight_ptr(void){return weights;}
float* input_ptr(void){return input;}
static float* conv(float *x,int n,int in,int out,float*w,float*y){
 int plane=n*n;
 for(int o=0;o<out;o++){
  float* dst=scratch+o*plane;
  for(int p=0;p<plane;p++)dst[p]=w[out*in*9+o];
  for(int c=0;c<in;c++)for(int ky=0;ky<3;ky++)for(int kx=0;kx<3;kx++){
   float coeff=w[((o*in+c)*3+ky)*3+kx];
   int dy=ky-1,dx=kx-1;
   for(int r=dy<0;r<n-(dy>0);r++)for(int col=dx<0;col<n-(dx>0);col++)dst[r*n+col]+=coeff*x[c*plane+(r+dy)*n+col+dx];
  }
  for(int r=0;r<n;r+=2)for(int col=0;col<n;col+=2){
   float v=0;for(int j=0;j<2;j++)for(int i=0;i<2;i++)if(dst[(r+j)*n+col+i]>v)v=dst[(r+j)*n+col+i];
   y[(o*n/2+r/2)*n/2+col/2]=v;
  }
 }
 return w+out*in*9+out;
}
static float* dense(float*x,int n,int out,float*w,float*y,int relu){
 for(int o=0;o<out;o++){float sum=w[out*n+o];for(int i=0;i<n;i++)sum+=x[i]*w[o*n+i];y[o]=relu&&sum<0?0:sum;}
 return w+n*out+out;
}
float* predict(void){
 float*w=conv(input,32,1,32,weights,first);
 w=conv(first,16,32,64,w,second);w=conv(second,8,64,64,w,third);
 w=dense(third,1024,256,w,hidden,1);dense(hidden,256,13,w,scores,0);return scores;
}

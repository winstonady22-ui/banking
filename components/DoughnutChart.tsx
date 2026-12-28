'use client'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

const DoughnutChart = ({ accounts }: DoughnutChartProps) => {

  const bankNames = accounts.map((account) => account.institutionName || account.name)
  const colors = ["#0747b6", "#2265d8", "#2f91fa"];
  const data = {
    datasets: [
      {
        label: "Connected banks",
        data: accounts.map(() => 1),
        backgroundColor: accounts.map(
          (_, index) => colors[index % colors.length]
        ),
      },
    ],
    labels: bankNames,
  };

  return (
    <Doughnut
      data={data}
      options={{
        cutout: "60%",
        plugins: {
          legend: {
            display: false,
          },
        },
      }}
    />
  );
};

export default DoughnutChart
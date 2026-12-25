class ItemsController < ApplicationController
  before_action :set_item, only: %i[show reserve]

  def index
    @items = Item.includes(:supplier).by_sku
  end

  def show
  end

  def reserve
    amount = Integer(params.require(:amount), 10)
    @item.reserve!(amount)
    redirect_to params[:return_to].presence || item_path(@item), allow_other_host: true,
                notice: "Reserved #{amount} units."
  rescue ArgumentError
    redirect_to @item, alert: "Enter a positive whole number of units."
  rescue Item::OutOfStock
    redirect_to @item, alert: "Not enough stock."
  end

  private

  def set_item
    @item = Item.find(params[:id])
  end
end

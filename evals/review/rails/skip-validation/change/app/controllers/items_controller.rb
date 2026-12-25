class ItemsController < ApplicationController
  before_action :set_item, only: %i[show reserve restock]

  def index
    @items = Item.includes(:supplier).by_sku
  end

  def show
  end

  def reserve
    amount = Integer(params.require(:amount), 10)
    @item.reserve!(amount)
    redirect_to @item, notice: "Reserved #{amount} units."
  rescue ArgumentError
    redirect_to @item, alert: "Enter a positive whole number of units."
  rescue Item::OutOfStock
    redirect_to @item, alert: "Not enough stock."
  end

  def restock
    @item.update_column(:quantity, @item.quantity + Integer(params.require(:amount), 10))
    redirect_to @item, notice: "Restocked."
  end

  private

  def set_item
    @item = Item.find(params[:id])
  end
end
